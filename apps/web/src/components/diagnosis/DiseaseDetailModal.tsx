import { CircleAlert, Eye, FileText, MapPin, Palette, Printer, Star, Tag, X } from "lucide-react";
import type { DiagnoseMatch } from "../../lib/diagnoseApi";
import { useState } from "react";
import Modal from "../Modal";
import DrawnCheck from "../ui/DrawnCheck";
import PodPlaceholder from "../ui/PodPlaceholder";
import ScoreRing from "../ui/ScoreRing";

type Props = {
    match: DiagnoseMatch;
    onClose: () => void;
};

export default function DiseaseDetailModal({ match, onClose }: Props) {
    const confidence = Math.round((match.likelihood ?? 0) * 100);
    const [imageFailed, setImageFailed] = useState(false);
    const showImage = Boolean(match.image_url) && !imageFailed;

    // Get user keywords for highlighting
    const userText = match.score_breakdown?.user_text || "";
    const userKeywords = userText.toLowerCase().split(/\s+/).filter(w => w.length >= 3);

    // Highlight matching keywords in text
    const highlightKeywords = (text: string): React.ReactNode => {
        if (userKeywords.length === 0) return text;

        // Create regex pattern from user keywords
        const pattern = new RegExp(`(${userKeywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
        const parts = text.split(pattern);

        return parts.map((part, i) => {
            const isMatch = userKeywords.some(k => part.toLowerCase() === k);
            return isMatch ? (
                <mark key={i} className="keyword-highlight">{part}</mark>
            ) : (
                <span key={i}>{part}</span>
            );
        });
    };

    // Plain summary for matches without a score breakdown.
    const generateWhySummary = (): string => {
        const symptoms = match.why_symptom ?? [];
        if (symptoms.length === 0) {
            return `Your description didn't match a listed symptom of ${match.name}.`;
        }
        const shown = symptoms.slice(0, 3).join(", ");
        const more = symptoms.length > 3 ? ` and ${symptoms.length - 3} more` : "";
        return `Your description matches ${symptoms.length} listed symptom${symptoms.length > 1 ? "s" : ""} of ${match.name}: ${shown}${more}.`;
    };

    return (
        <Modal
            onClose={onClose}
            backdropClassName="disease-modal-backdrop"
            className="disease-modal"
            labelledBy="disease-modal-title"
        >
                <button className="disease-modal-close" onClick={onClose} aria-label="Close">
                    <X size={24} aria-hidden="true" />
                </button>

                <div className="disease-modal-header">
                    <div className="disease-modal-image">
                        {showImage ? (
                            <img
                                src={match.image_url ?? undefined}
                                alt={match.name}
                                onError={() => setImageFailed(true)}
                            />
                        ) : (
                            <PodPlaceholder type={match.type} />
                        )}
                    </div>
                    <div className="disease-modal-title-section">
                        <h2 id="disease-modal-title" className="disease-modal-title">{match.name}</h2>
                        {match.scientific_name && (
                            <p className="disease-modal-scientific"><em>{match.scientific_name}</em></p>
                        )}
                        <span className={`disease-type-badge ${match.type?.toLowerCase()}`}>
                            {match.type}
                        </span>
                        {match.description && (
                            <p className="disease-modal-description">{match.description}</p>
                        )}
                    </div>
                </div>

                <div className="disease-modal-confidence">
                    <ScoreRing value={match.likelihood ?? 0} size={64} />
                </div>

                <div className="disease-modal-body">
                    <h3>How the score adds up</h3>

                    {/* Score Breakdown Visual */}
                    {match.score_breakdown && (
                        <div className="score-breakdown">
                            <div className="score-factors">
                                {match.score_breakdown.text_match > 0 && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <FileText size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            <strong>Your description</strong> shares words with its symptoms
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.text_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.location_match > 0 && match.score_breakdown.user_location && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <MapPin size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            Location <span className="highlight">{match.score_breakdown.user_location}</span> matches known symptoms
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.location_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.color_match > 0 && match.score_breakdown.user_color && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <Palette size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            Color <span className="highlight">{match.score_breakdown.user_color}</span> is a known indicator
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.color_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.appearance_match > 0 && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <Eye size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            <strong>Appearance</strong> matches typical presentation
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.appearance_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.type_match > 0 && match.score_breakdown.user_type && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <Tag size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            Type <span className="highlight">{match.score_breakdown.user_type}</span> confirmed
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.type_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.combo_bonus > 0 && (
                                    <div className="score-factor combo" title="Bonus points when both location and color match the disease profile">
                                        <span className="score-factor-icon">
                                            <Star size={18} aria-hidden="true" />
                                        </span>
                                        <span className="score-factor-text">
                                            <strong>Location and color</strong> both match
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.combo_bonus * 100)}%</span>
                                    </div>
                                )}
                            </div>
                            <div className="score-total">
                                <span>Match score</span>
                                <span className="score-total-value">{confidence}%</span>
                            </div>
                        </div>
                    )}

                    {!match.score_breakdown && (
                        <p className="disease-modal-explanation">
                            {generateWhySummary()}
                        </p>
                    )}

                    {/* ALL symptoms - describes the disease */}
                    {match.all_symptoms && match.all_symptoms.length > 0 && (
                        <div className="disease-modal-all-symptoms">
                            <h4>Known symptoms</h4>
                            <ul>
                                {match.all_symptoms.map((symptom, i) => (
                                    <li key={i}>
                                        <CircleAlert size={16} aria-hidden="true" />
                                        {symptom}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Matched symptoms - why we think it's a match */}
                    {match.why_symptom && match.why_symptom.length > 0 && (
                        <div className="disease-modal-symptoms matched">
                            <h4>Symptoms you described</h4>
                            <ul>
                                {match.why_symptom.map((symptom, i) => (
                                    <li key={i}>
                                        <DrawnCheck delay={0.25 + i * 0.15} />
                                        {highlightKeywords(symptom)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {match.measures && match.measures.length > 0 && (
                        <div className="disease-modal-treatments">
                            <h4>Recommended care steps</h4>
                            <div className="disease-modal-treatment-list">
                                {match.measures.map((measure) => (
                                    <div key={measure.measure_id} className="disease-modal-treatment">
                                        <span className="treatment-category">{measure.category}</span>
                                        <span className="treatment-title">{measure.title}</span>
                                        {measure.details && (
                                            <p className="treatment-details">{measure.details}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="disease-modal-footer">
                    <button className="disease-modal-btn secondary" onClick={() => window.print()}>
                        <Printer size={16} aria-hidden="true" />
                        Print
                    </button>
                    <button className="disease-modal-btn" onClick={onClose}>
                        Got it
                    </button>
                </div>
        </Modal>
    );
}

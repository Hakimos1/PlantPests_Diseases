import type { DiagnoseMatch } from "../../lib/diagnoseApi";
import { useEffect } from "react";
import { createPortal } from "react-dom";

type Props = {
    match: DiagnoseMatch;
    onClose: () => void;
};

export default function DiseaseDetailModal({ match, onClose }: Props) {
    const confidence = Math.round((match.likelihood ?? 0) * 100);

    // Get user keywords for highlighting
    const userText = match.score_breakdown?.user_text || "";
    const userKeywords = userText.toLowerCase().split(/\s+/).filter(w => w.length >= 3);

    // Lock body scroll and handle ESC key when modal is open
    useEffect(() => {
        document.body.style.overflow = 'hidden';

        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEsc);

        return () => {
            document.body.style.overflow = '';
            document.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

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

    // Generate "Why" summary based on matching symptoms
    const generateWhySummary = (): string => {
        const symptomCount = match.why_symptom?.length ?? 0;

        // Confidence-based language
        let confidenceText = "";
        if (confidence >= 80) {
            confidenceText = "We're highly confident";
        } else if (confidence >= 60) {
            confidenceText = "There's a strong indication";
        } else if (confidence >= 40) {
            confidenceText = "Based on the available symptoms, it's possible";
        } else {
            confidenceText = "While less certain, it's worth considering";
        }

        // Build the why explanation
        if (symptomCount === 0) {
            return `${confidenceText} that this could be ${match.name}, a ${match.type?.toLowerCase() || 'condition'} that commonly affects plants with similar characteristics to yours.`;
        }

        const symptomSummary = match.why_symptom!.slice(0, 3).join(', ');
        const moreSymptoms = symptomCount > 3 ? ` and ${symptomCount - 3} more related symptoms` : '';

        return `${confidenceText} this is ${match.name} because your plant shows: ${symptomSummary}${moreSymptoms}. Our analysis matched ${symptomCount} symptom${symptomCount > 1 ? 's' : ''} from our database with a ${confidence}% confidence score.`;
    };

    // Render modal at document.body level using Portal
    return createPortal(
        <div className="disease-modal-backdrop" onClick={onClose}>
            <div className="disease-modal" onClick={(e) => e.stopPropagation()}>
                <button className="disease-modal-close" onClick={onClose} aria-label="Close">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                </button>

                <div className="disease-modal-header">
                    <div className="disease-modal-image">
                        <img
                            src={match.image_url || "/diseases/placeholder.svg"}
                            alt={match.name}
                            onError={(e) => {
                                e.currentTarget.src = "/diseases/placeholder.svg";
                            }}
                        />
                    </div>
                    <div className="disease-modal-title-section">
                        <span className={`disease-type-badge ${match.type?.toLowerCase()}`}>
                            {match.type}
                        </span>
                        <h2 className="disease-modal-title">{match.name}</h2>
                        {match.scientific_name && (
                            <p className="disease-modal-scientific"><em>{match.scientific_name}</em></p>
                        )}
                        {match.description && (
                            <p className="disease-modal-description">{match.description}</p>
                        )}
                    </div>
                </div>

                <div className="disease-modal-confidence">
                    <div className="disease-modal-confidence-header">
                        <span>Match Confidence</span>
                        <span className="disease-modal-confidence-value">{confidence}%</span>
                    </div>
                    <div className="disease-modal-confidence-bar">
                        <div
                            className="disease-modal-confidence-fill"
                            style={{ width: `${confidence}%` }}
                        />
                    </div>
                </div>

                <div className="disease-modal-body">
                    <h3>Why we think it's {match.name}</h3>

                    {/* Score Breakdown Visual */}
                    {match.score_breakdown && (
                        <div className="score-breakdown">
                            <div className="score-breakdown-intro">
                                Our diagnosis algorithm analyzed your inputs and found these matches:
                            </div>
                            <div className="score-factors">
                                {match.score_breakdown.text_match > 0 && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14,2 14,8 20,8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                                        </span>
                                        <span className="score-factor-text">
                                            <strong>Symptom description</strong> matched keywords in our database
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.text_match * 100)}%</span>
                                    </div>
                                )}
                                {match.score_breakdown.location_match > 0 && match.score_breakdown.user_location && (
                                    <div className="score-factor">
                                        <span className="score-factor-icon">
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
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
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="13.5" cy="6.5" r="2.5" /><circle cx="19" cy="17" r="2.5" /><circle cx="5" cy="17" r="2.5" /><path d="M13.5 9a8.5 8.5 0 1 0 0 7" /></svg>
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
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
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
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg>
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
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg>
                                        </span>
                                        <span className="score-factor-text">
                                            <strong>Combo bonus:</strong> location + color both match!
                                        </span>
                                        <span className="score-factor-value">+{Math.round(match.score_breakdown.combo_bonus * 100)}%</span>
                                    </div>
                                )}
                            </div>
                            <div className="score-total">
                                <span>Total Confidence</span>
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
                            <h4>Typical Symptoms of {match.name}</h4>
                            <p className="symptoms-intro">
                                This {match.type?.toLowerCase()} typically presents with:
                            </p>
                            <ul>
                                {match.all_symptoms.map((symptom, i) => (
                                    <li key={i}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="10" />
                                            <line x1="12" y1="8" x2="12" y2="12" />
                                            <line x1="12" y1="16" x2="12.01" y2="16" />
                                        </svg>
                                        {symptom}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Matched symptoms - why we think it's a match */}
                    {match.why_symptom && match.why_symptom.length > 0 && (
                        <div className="disease-modal-symptoms matched">
                            <h4>Why We Think It's a Match</h4>
                            <p className="symptoms-intro">
                                Your description matched these symptoms in our database:
                            </p>
                            <ul>
                                {match.why_symptom.map((symptom, i) => (
                                    <li key={i}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                        {highlightKeywords(symptom)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {match.measures && match.measures.length > 0 && (
                        <div className="disease-modal-treatments">
                            <h4>Recommended Treatments</h4>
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
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="6 9 6 2 18 2 18 9" />
                            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <rect x="6" y="14" width="12" height="8" />
                        </svg>
                        Print
                    </button>
                    <button className="disease-modal-btn" onClick={onClose}>
                        Got it
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

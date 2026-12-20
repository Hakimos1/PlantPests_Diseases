import { useEffect, useState } from "react";
import { getPodMedia, type PodMedia } from "../lib/podsApi";
import "./PodMediaBlock.css";

// Photo, credit and a short Wikipedia summary for one pest/disease, loaded when shown.
// Render it with key={podId} so switching to another pest starts fresh.
export default function PodMediaBlock({ podId, name }: { podId: number; name: string }) {
    const [media, setMedia] = useState<PodMedia | null>(null);
    const [loading, setLoading] = useState(true);
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getPodMedia(podId, controller.signal)
            .then(setMedia)
            .catch((err) => {
                if (!controller.signal.aborted) console.error(err);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [podId]);

    if (loading) return <div className="pod-media-skeleton" aria-hidden="true" />;
    if (!media) return null;

    const showImage = Boolean(media.image_url) && !imageFailed;
    if (!showImage && !media.summary) return null;

    return (
        <div className="pod-media">
            {showImage && (
                <figure className="pod-media-figure">
                    <img
                        src={media.image_url ?? undefined}
                        alt={name}
                        className="pod-media-image"
                        onError={() => setImageFailed(true)}
                    />
                    <figcaption className="pod-media-credit">
                        Photo:{" "}
                        {media.image_source_url ? (
                            <a href={media.image_source_url} target="_blank" rel="noreferrer">
                                {media.image_author || "Wikimedia Commons"}
                            </a>
                        ) : (
                            media.image_author || "Wikimedia Commons"
                        )}
                        {media.image_license && <>, {media.image_license}</>}
                    </figcaption>
                </figure>
            )}
            {media.summary && (
                <p className="pod-media-summary">
                    {media.summary}{" "}
                    {media.summary_url && (
                        <a href={media.summary_url} target="_blank" rel="noreferrer" className="pod-media-source">
                            Wikipedia
                        </a>
                    )}
                </p>
            )}
        </div>
    );
}

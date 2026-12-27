import { CheckCircle2, Clock, Circle, XCircle } from 'lucide-react';

const LOST_STAGES = [
  { key: 'Searching', label: 'Searching' },
  { key: 'Found', label: 'Found' },
  { key: 'Delivered to Admin', label: 'Delivered to Admin' },
  { key: 'Returned Successfully', label: 'Returned to Owner' },
];

const FOUND_STAGES = [
  { key: 'Found', label: 'Found' },
  { key: 'Handed Over to Admin', label: 'Handed Over to Admin' },
  { key: 'Returned Successfully', label: 'Returned to Owner' },
];

/**
 * Renders the real tracking timeline derived strictly from MongoDB `trackingStatus`.
 * Completed stages show green checkmarks; pending stages show grey/orange.
 * "Not Returned" is shown ONLY when explicitly set by the admin.
 */
export default function TrackingTimeline({ type = 'Lost', trackingStatus, status, compact = false }) {
  const isLost = type === 'Lost';
  const stages = isLost ? LOST_STAGES : FOUND_STAGES;

  const actualStatus =
    trackingStatus ||
    (status === 'Returned' ? 'Returned Successfully' : isLost ? 'Searching' : 'Found');

  const isNotReturned = actualStatus === 'Not Returned';
  const isReturned = actualStatus === 'Returned Successfully';
  const activeIndex = stages.findIndex((stage) => stage.key === actualStatus);

  if (isNotReturned) {
    return (
      <div className={`tracking-timeline ${compact ? 'tracking-compact' : ''}`}>
        <div className="tracking-not-returned">
          <XCircle size={16} />
          <span>Not Returned</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`tracking-timeline ${compact ? 'tracking-compact' : ''}`}
      aria-label="Tracking timeline"
    >
      {stages.map((stage, index) => {
        let state = 'pending';
        if (isReturned || (activeIndex !== -1 && index < activeIndex)) {
          state = 'completed';
        } else if (index === activeIndex) {
          state = 'current';
        }

        const Icon =
          state === 'completed' ? CheckCircle2 : state === 'current' ? Clock : Circle;

        return (
          <div key={stage.key} className={`tracking-step tracking-step-${state}`}>
            <Icon size={compact ? 14 : 16} className="tracking-step-icon" />
            <span className="tracking-step-label">{stage.label}</span>
          </div>
        );
      })}
    </div>
  );
}

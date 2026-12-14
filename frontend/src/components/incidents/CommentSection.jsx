import { useState } from 'react';
import { addComment } from '../../api/incidents.js';
import Button from '../Button.jsx';
import Card from '../Card.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import TextAreaField from '../TextAreaField.jsx';
import { formatDateTime } from '../../utils/formatDate.js';
import { getErrorMessage } from '../../utils/getErrorMessage.js';
import { canCommentOnIncident } from '../../utils/incidentPermissions.js';

// A comment with no author was written automatically by OpsDesk monitoring.
const getAuthorName = (comment) => {
  if (comment.author) {
    return comment.author.name;
  }
  return 'OpsDesk Monitoring';
};

function CommentSection({ incident, onUpdated }) {
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsPosting(true);

    try {
      const updatedIncident = await addComment(incident._id, message);
      onUpdated(updatedIncident);
      setMessage(''); // empty the box for the next comment
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setIsPosting(false);
  };

  return (
    <Card title={`Comments (${incident.comments.length})`}>
      {incident.comments.length === 0 && <p className="text-sm text-slate-500">No comments yet.</p>}

      <ul className="space-y-4">
        {incident.comments.map((comment) => (
          <li key={comment._id} className="text-sm">
            <div className="flex items-baseline gap-2">
              <span className={comment.author ? 'font-medium text-slate-800' : 'font-medium text-purple-700'}>
                {getAuthorName(comment)}
              </span>
              <span className="text-xs text-slate-400">{formatDateTime(comment.createdAt)}</span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-slate-700">{comment.message}</p>
          </li>
        ))}
      </ul>

      {canCommentOnIncident(incident) ? (
        <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <ErrorAlert message={errorMessage} />
          <TextAreaField
            id="comment"
            label="Add a comment"
            rows={3}
            maxLength={2000}
            required
            value={message}
            onChange={setMessage}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={isPosting}>
              {isPosting ? 'Posting...' : 'Post comment'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-500">Closed incidents cannot receive comments.</p>
      )}
    </Card>
  );
}

export default CommentSection;

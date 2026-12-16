import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createIncident } from '../api/incidents.js';
import Button from '../components/Button.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FormField from '../components/FormField.jsx';
import SelectField from '../components/SelectField.jsx';
import TextAreaField from '../components/TextAreaField.jsx';
import { INCIDENT_CATEGORIES, INCIDENT_PRIORITIES } from '../constants/incidents.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

function ReportIncidentPage() {
  usePageTitle('Report incident');

  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('P3');
  const [category, setCategory] = useState('other');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const incident = await createIncident({ title, description, priority, category });
      // Go straight to the new incident's page.
      await navigate(`/incidents/${incident._id}`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/incidents" className="text-sm text-blue-700 hover:underline">
          &larr; Back to incidents
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Report an incident</h1>
        <p className="mt-1 text-slate-600">Describe what is broken. An engineer will pick it up.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <ErrorAlert message={errorMessage} />

        <FormField
          id="title"
          label="Title"
          required
          maxLength={120}
          placeholder="e.g. VPN disconnects every few minutes"
          value={title}
          onChange={setTitle}
        />
        <TextAreaField
          id="description"
          label="Description"
          required
          rows={6}
          maxLength={5000}
          placeholder="What happened? When did it start? Who is affected?"
          value={description}
          onChange={setDescription}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField id="priority" label="Priority" options={INCIDENT_PRIORITIES} value={priority} onChange={setPriority} />
          <SelectField id="category" label="Category" options={INCIDENT_CATEGORIES} value={category} onChange={setCategory} />
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/incidents" className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
            Cancel
          </Link>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit incident'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default ReportIncidentPage;

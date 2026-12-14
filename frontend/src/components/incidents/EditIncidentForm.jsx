import { useState } from 'react';
import { updateIncident } from '../../api/incidents.js';
import Button from '../Button.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import FormField from '../FormField.jsx';
import SelectField from '../SelectField.jsx';
import TextAreaField from '../TextAreaField.jsx';
import { INCIDENT_CATEGORIES, INCIDENT_PRIORITIES } from '../../constants/incidents.js';
import { getErrorMessage } from '../../utils/getErrorMessage.js';

// Replaces the description box while the user is editing. The fields start with the current values.
function EditIncidentForm({ incident, onUpdated, onClose }) {
  const [title, setTitle] = useState(incident.title);
  const [description, setDescription] = useState(incident.description);
  const [priority, setPriority] = useState(incident.priority);
  const [category, setCategory] = useState(incident.category);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSaving(true);

    try {
      const updatedIncident = await updateIncident(incident._id, { title, description, priority, category });
      onUpdated(updatedIncident);
      onClose();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-blue-200 bg-white p-5 shadow-sm">
      <ErrorAlert message={errorMessage} />

      <FormField id="edit-title" label="Title" required maxLength={120} value={title} onChange={setTitle} />
      <TextAreaField
        id="edit-description"
        label="Description"
        required
        rows={6}
        maxLength={5000}
        value={description}
        onChange={setDescription}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="edit-priority" label="Priority" options={INCIDENT_PRIORITIES} value={priority} onChange={setPriority} />
        <SelectField id="edit-category" label="Category" options={INCIDENT_CATEGORIES} value={category} onChange={setCategory} />
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

export default EditIncidentForm;

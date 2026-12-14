import { useState } from 'react';
import { createService } from '../../api/services.js';
import Button from '../Button.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import FormField from '../FormField.jsx';
import { getErrorMessage } from '../../utils/getErrorMessage.js';

// Admin only: register a new service for OpsDesk to watch.
function AddServiceForm({ onAdded, onClose }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSaving(true);

    try {
      const service = await createService({ name, url, description });
      onAdded(service);
      onClose();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-blue-200 bg-white p-5 shadow-sm">
      <h2 className="font-medium">Add a service</h2>
      <ErrorAlert message={errorMessage} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="service-name" label="Name" required maxLength={60} placeholder="Payroll API" value={name} onChange={setName} />
        <FormField
          id="service-url"
          label="Health check URL"
          required
          placeholder="https://payroll.example.com/health"
          value={url}
          onChange={setUrl}
        />
      </div>
      <FormField
        id="service-description"
        label="Description (optional)"
        maxLength={500}
        value={description}
        onChange={setDescription}
      />

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Adding...' : 'Add service'}
        </Button>
      </div>
    </form>
  );
}

export default AddServiceForm;

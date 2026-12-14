import { useAuth } from '../hooks/useAuth.js';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import { useToast } from '../hooks/useToast.js';

// Turns live server events into pop-up messages. It draws nothing itself.
// Pages refresh their own data separately (see useSocketEvent in each page).
function LiveNotifications() {
  const { user } = useAuth();
  const showToast = useToast();

  // No need to tell people about things they just did themselves.
  const isMyOwnAction = (payload) => {
    return payload.actorId === user._id;
  };

  useSocketEvent('incident:created', (payload) => {
    if (isMyOwnAction(payload)) {
      return;
    }
    const { incident } = payload;
    let type = 'info';
    if (incident.priority === 'P1') {
      type = 'danger';
    }
    showToast({
      type,
      message: `New ${incident.priority} incident ${incident.incidentNumber}: ${incident.title}`,
      linkTo: `/incidents/${incident.id}`,
    });
  });

  useSocketEvent('incident:updated', (payload) => {
    // Only assignments get a pop-up; other updates just refresh the pages quietly.
    if (isMyOwnAction(payload) || payload.action !== 'assigned') {
      return;
    }
    const { incident } = payload;
    showToast({
      message: `${incident.incidentNumber} was assigned: ${incident.title}`,
      linkTo: `/incidents/${incident.id}`,
    });
  });

  useSocketEvent('service:status', (payload) => {
    const { service } = payload;

    if (service.status === 'down') {
      showToast({ type: 'danger', message: `${service.name} is DOWN: ${service.lastError}`, linkTo: '/services' });
    }

    if (service.status === 'up' && payload.previousStatus === 'down') {
      showToast({ type: 'success', message: `${service.name} is back up`, linkTo: '/services' });
    }
  });

  return null;
}

export default LiveNotifications;

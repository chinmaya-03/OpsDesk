import { useEffect } from 'react';

// Sets the browser tab text, e.g. usePageTitle('Incidents') -> "Incidents · OpsDesk".
export const usePageTitle = (title) => {
  useEffect(() => {
    document.title = `${title} · OpsDesk`;
  }, [title]);
};

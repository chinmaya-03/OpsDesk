// Turns any Axios error into one sentence we can show the user.
export const getErrorMessage = (error) => {
  // The server answered with our standard error shape: { success: false, message, details? }
  if (error.response && error.response.data && error.response.data.message) {
    const { message, details } = error.response.data;

    // Validation errors list each problem, e.g. "Name is required; Password must be ..."
    if (details && details.length > 0) {
      return details.join('. ');
    }
    return message;
  }

  // No response at all: the server is down or unreachable.
  if (error.request) {
    return 'Cannot reach the server. Please try again.';
  }

  return 'Something went wrong. Please try again.';
};

export function ValidationMessage({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} className="text-sm text-red-600 mt-1.5 font-medium" role="alert">
      {message}
    </p>
  );
}

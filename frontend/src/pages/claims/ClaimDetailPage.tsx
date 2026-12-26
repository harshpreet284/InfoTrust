import { useParams } from 'react-router-dom';

export function ClaimDetailPage() {
  const { claimId } = useParams<{ claimId: string }>();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Claim Details</h1>
      {claimId && <p className="mt-2 text-sm text-muted-foreground">{claimId}</p>}
    </div>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Send } from 'lucide-react';
import { Alert, AlertDescription } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { Textarea } from '../../components/ui/Textarea';
import {
  CLAIM_TEXT_MAX_LENGTH,
  CLAIM_TEXT_MIN_LENGTH,
  ClaimSubmissionSchema
} from '../../schemas/claim.schema';
import type { ClaimSubmissionFormValues } from '../../schemas/claim.schema';
import { cn } from '../../lib/utils';

const SUBMISSION_GUIDANCE: readonly string[] = [
  'Submit one clear, verifiable factual statement.',
  'Use plain text only and avoid HTML tags or unrelated commentary.',
  'InfoTrust evaluates claims using multiple independent signals, including model classification, external fact-check evidence, narrative context, and rule-based checks.',
  'Not every submitted claim will receive a definitive answer.'
];

export function SubmitClaimPage() {
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<ClaimSubmissionFormValues>({
    resolver: zodResolver(ClaimSubmissionSchema),
    defaultValues: {
      claim_text: ''
    },
    mode: 'onTouched'
  });

  const rawClaimText = watch('claim_text') ?? '';
  const trimmedLength = rawClaimText.trim().length;
  const isOverLimit = trimmedLength > CLAIM_TEXT_MAX_LENGTH;
  const isBelowMinimum = trimmedLength > 0 && trimmedLength < CLAIM_TEXT_MIN_LENGTH;
  const overflowCount = trimmedLength - CLAIM_TEXT_MAX_LENGTH;

  // Placeholder handler: API integration and post-submission navigation are intentionally
  // excluded from this task. Never simulates submission success or redirects to a fake claim ID.
  const handleValidatedSubmit = () => {
    setValidationNotice(
      'Your claim passed client-side validation. Submission to the analysis service is not connected yet, so no claim was saved.'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Submit a Claim
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/85 sm:text-base">
          Enter a textual claim to prepare it for evidence-based credibility assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Claim details</CardTitle>
            <CardDescription>
              Leading and trailing whitespace is trimmed when validating length.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {validationNotice && (
              <Alert variant="info" className="mb-5">
                <AlertDescription>{validationNotice}</AlertDescription>
              </Alert>
            )}

            <form
              className="space-y-4"
              onSubmit={handleSubmit(handleValidatedSubmit, () => setValidationNotice(null))}
              noValidate
            >
              <div>
                <Textarea
                  label="Claim text"
                  required
                  rows={7}
                  placeholder="Enter a factual, verifiable claim to assess..."
                  error={errors.claim_text?.message}
                  aria-describedby="claim-text-counter"
                  {...register('claim_text', {
                    onChange: () => {
                      if (validationNotice) setValidationNotice(null);
                    }
                  })}
                />

                <div
                  id="claim-text-counter"
                  className={cn(
                    'mt-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums',
                    isOverLimit ? 'font-medium text-destructive' : 'text-muted-foreground'
                  )}
                >
                  <span>
                    {trimmedLength} / {CLAIM_TEXT_MAX_LENGTH} characters
                  </span>
                  {isOverLimit && <span>{overflowCount} over limit</span>}
                  {!isOverLimit && isBelowMinimum && (
                    <span>Minimum {CLAIM_TEXT_MIN_LENGTH} characters required</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Button type="submit" leftIcon={<Send className="h-4 w-4" />}>
                  Submit claim
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              <CardTitle className="text-base">Submission guidance</CardTitle>
            </div>
            <CardDescription>Tips for clear, assessable claims.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm leading-relaxed text-foreground/90">
              {SUBMISSION_GUIDANCE.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary"
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

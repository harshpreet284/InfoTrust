import { z } from 'zod';

export const CLAIM_TEXT_MIN_LENGTH = 10;
export const CLAIM_TEXT_MAX_LENGTH = 2000;

// Matches backend ClaimCreateSchema plain-text check in backend/claims/schemas.py
// eslint-disable-next-line no-useless-escape
const HTML_TAG_REGEX = /<[a-zA-Z\/][^>]*>/;

export const ClaimSubmissionSchema = z.object({
  claim_text: z
    .string()
    .trim()
    .min(
      CLAIM_TEXT_MIN_LENGTH,
      `Claim text must be at least ${CLAIM_TEXT_MIN_LENGTH} characters.`
    )
    .max(
      CLAIM_TEXT_MAX_LENGTH,
      `Claim text must be at most ${CLAIM_TEXT_MAX_LENGTH} characters.`
    )
    .refine((value) => !HTML_TAG_REGEX.test(value), {
      message: 'Claim text must be plain text only. HTML is not allowed.'
    })
});

export type ClaimSubmissionFormValues = z.infer<typeof ClaimSubmissionSchema>;

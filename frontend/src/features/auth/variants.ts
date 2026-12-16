import type { AuthVariant } from '@/features/auth/authAdapter';
import type { AuthMode } from '@/features/auth/schemas';
import type { PictureName } from '@/lib/pictures';

type VariantContent = {
  id: AuthVariant;
  label: string;
  picture: PictureName;
  /** Accent mixed into the glass card at rest: each variant is tinted a little differently. */
  tint: string;
  headline: Record<AuthMode, string>;
  text: string;
};

export const AUTH_VARIANTS: readonly [VariantContent, ...VariantContent[]] = [
  {
    id: 'buyer',
    label: 'Buyer',
    // battery-1 as named by the owner.
    picture: 'battery-1',
    tint: '2%',
    headline: {
      'sign-in': 'Welcome back. Check the battery before you buy.',
      'sign-up': 'Check the battery before you buy.',
    },
    text: 'Compare the battery of each car you look at, from the measured capacity the seller gives you.',
  },
  {
    id: 'seller',
    label: 'Seller',
    picture: 'battery-3d',
    tint: '4%',
    headline: {
      'sign-in': 'Welcome back. Give buyers a clear battery summary.',
      'sign-up': 'Give buyers a clear battery summary.',
    },
    text: 'Show a capacity-based estimate next to the assumptions and limits behind it.',
  },
];

export function variantFrom(value: string | null): VariantContent {
  return AUTH_VARIANTS.find((variant) => variant.id === value) ?? AUTH_VARIANTS[0];
}

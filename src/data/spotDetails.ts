import { KUNMING_DETAILS } from './details/kunming';
import { JIANSHUI_DETAILS } from './details/jianshui';
import { FOOD_DETAILS } from './details/food';

export const SPOT_DETAILS: Record<string, string[]> = {
  ...KUNMING_DETAILS,
  ...JIANSHUI_DETAILS,
  ...FOOD_DETAILS,
};
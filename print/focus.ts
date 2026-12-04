/**
 * Art direction for print: which point of each picture a component keeps in view, as [x %, y %, zoom].
 * Without an entry a picture uses the crop from the rules' image column, or its middle. Checked by eye in the gallery
 * (`pnpm print ru <component> --preview`); a new card only needs an entry here if its picture sits badly.
 */
export const FOCUS: Record<string, [number, number, number?]> = {
  "father.thomas_jefferson": [50, 5, 1]
};

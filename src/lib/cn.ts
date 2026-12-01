/** Join CSS class names, skipping empty/false values: cn('a', cond && 'b') */
export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')

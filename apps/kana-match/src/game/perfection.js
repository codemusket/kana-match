// How perfectly the player used what they had seen, in whole percent. Rounded down, so 100 means no slips.
export const perfection = (pairs, slips) => Math.floor((pairs * 100) / (pairs + slips));

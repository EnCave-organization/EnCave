/** Le minimum du groupe ne dépasse jamais les places choisies. À part, sans dépendance : l'écran le calcule aussi, dans le navigateur. */
export const minimumPublie = (minimum: number, places: number): number => Math.min(minimum, places);

// The few colours that everything painted shares.
export const INK = '#2c1d14';
export const GOLD = '#f2c744', BONE = '#efe6cf';

/** A side's colours: its banners, tabards and roofs. Yours are blue, the rival's red; grey is nobody's. */
export interface Banner {
  main: string;
  dark: string;
  light: string;
}
export const BANNERS: readonly Banner[] = [
  { main: '#3f72d8', dark: '#28499a', light: '#9cbcf6' },
  { main: '#cc4638', dark: '#8f2a23', light: '#f3a092' },
];
export const NOBODY: Banner = { main: '#8d8a84', dark: '#625f5a', light: '#c9c6bf' };
export const bannerOf = (owner: number): Banner => BANNERS[owner] ?? NOBODY;

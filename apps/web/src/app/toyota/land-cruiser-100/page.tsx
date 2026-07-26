import { permanentRedirect } from 'next/navigation';

/**
 * The only retained prototype-route redirect. Vehicle route identity is always
 * manufacturer / model / body; this static page must not become a generic
 * two-segment route.
 */
export default function LegacyLandCruiser100Redirect() {
  permanentRedirect('/toyota/land-cruiser/100');
}

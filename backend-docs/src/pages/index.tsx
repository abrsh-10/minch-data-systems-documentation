import { Redirect } from '@docusaurus/router';
import { JSX } from 'react/jsx-runtime';

export default function Home(): JSX.Element {
  return <Redirect to="/docs/backend-docs/01-overview" />;
}

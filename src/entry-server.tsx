import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppRoutes } from './App';

// Use the context type expected by HelmetProvider
type HelmetContext = NonNullable<
  React.ComponentProps<typeof HelmetProvider>['context']
>;

export function render(url: string, base = '/') {
  const helmetContext = {} as HelmetContext;
  const normalizedBase = base === '/' ? '' : base.replace(/\/+$/, '');
  const initialEntry = normalizedBase
    ? `${normalizedBase}${url === '/' ? '/' : url}`
    : url;

  const app = (
    <HelmetProvider context={helmetContext}>
      <MemoryRouter basename={normalizedBase || undefined} initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </HelmetProvider>
  );

  const html = renderToString(app);

  return {
    html,
    helmet: helmetContext.helmet,
  };
}

import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';

import { RouteErrorBoundary } from '@/app/RouteErrorBoundary';
import { RequireAccount } from '@/features/auth/RequireAccount';
import { AppLayout } from '@/layouts/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Pages other than Home load on demand, so the first visit downloads only Home.
const page = (load: () => Promise<{ Component: ComponentType }>) => ({ lazy: load });

// `import.meta.env.DEV` is replaced at build time, so the production build
// drops this route and never includes the page's code.
const developmentRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'design',
        // Renders nothing while the page's code loads on a direct visit.
        hydrateFallbackElement: <></>,
        lazy: async () => {
          const { DesignPage } = await import('@/pages/DesignPage');
          return { Component: DesignPage };
        },
      },
      {
        path: 'advanced-dashboard-preview',
        hydrateFallbackElement: <></>,
        lazy: async () => {
          const { AdvancedDashboardPreviewPage } = await import('@/pages/AdvancedDashboardPreviewPage');
          return { Component: AdvancedDashboardPreviewPage };
        },
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    path: '/',
    // Shown for a moment on a direct visit while a page's code loads.
    hydrateFallbackElement: <></>,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            // A failing page is replaced here, so the header and navigation stay.
            errorElement: <RouteErrorBoundary />,
            children: [
              { index: true, element: <HomePage /> },
              ...developmentRoutes,
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
      // Light and dark only, without the site header.
      {
        path: 'sign-in',
        errorElement: <RouteErrorBoundary />,
        ...page(async () => ({ Component: (await import('@/pages/AuthPage')).SignInPage })),
      },
      {
        path: 'sign-up',
        errorElement: <RouteErrorBoundary />,
        ...page(async () => ({ Component: (await import('@/pages/AuthPage')).SignUpPage })),
      },
      ...(['confirm', 'recover', 'resend', 'reset'] as const).map((mode) => ({
        path: 'auth/' + mode,
        ...page(async () => {
          const { AccountLinkPage } = await import('@/pages/AccountLinkPage');
          return { Component: () => <AccountLinkPage mode={mode} /> };
        }),
      })),
      // Dashboard shell. The assessment pages keep their paths inside it.
      // All dashboard pages require a verified account.
      {
        element: <RequireAccount />,
        children: [
          {
            ...page(async () => ({
              Component: (await import('@/layouts/DashboardLayout')).DashboardLayout,
            })),
            children: [
              {
                errorElement: <RouteErrorBoundary />,
                children: [
                  {
                    path: 'dashboard',
                    ...page(async () => ({
                      Component: (await import('@/pages/DashboardPage')).DashboardPage,
                    })),
                  },
                  {
                    path: 'dashboard/results',
                    ...page(async () => ({
                      Component: (await import('@/pages/ResultsPage')).ResultsPage,
                    })),
                  },
                  {
                    path: 'dashboard/results/:reportId',
                    ...page(async () => ({
                      Component: (await import('@/pages/SavedReportPage')).SavedReportPage,
                    })),
                  },
                  {
                    path: 'dashboard/guide',
                    ...page(async () => ({
                      Component: (await import('@/pages/GuidePage')).GuidePage,
                    })),
                  },
                  {
                    path: 'dashboard/profile',
                    ...page(async () => ({
                      Component: (await import('@/pages/ProfilePage')).ProfilePage,
                    })),
                  },
                  // Unknown addresses under /dashboard are protected too.
                  { path: 'dashboard/*', element: <NotFoundPage /> },
                  {
                    path: 'quick-assessment',
                    ...page(async () => ({
                      Component: (await import('@/pages/QuickAssessmentPage')).QuickAssessmentPage,
                    })),
                  },
                  {
                    path: 'quick-assessment/results',
                    ...page(async () => ({
                      Component: (await import('@/pages/QuickResultsPage')).QuickResultsPage,
                    })),
                  },
                  {
                    path: 'advanced-analysis',
                    ...page(async () => ({
                      Component: (await import('@/pages/AdvancedAnalysisPage'))
                        .AdvancedAnalysisPage,
                    })),
                  },
                  {
                    path: 'advanced-analysis/results',
                    ...page(async () => ({
                      Component: (await import('@/pages/AdvancedResultsPage')).AdvancedResultsPage,
                    })),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

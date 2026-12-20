import { createBrowserRouter } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { PrivateRoute } from '../components/PrivateRoute';
import { EntriesPage } from '../pages/EntriesPage';
import { EntryDetailsPage } from '../pages/EntryDetailsPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { WatchlistPage } from '../pages/WatchlistPage';
import { RegisterPage } from '../pages/RegisterPage';

export const router = createBrowserRouter([
    {
        path: '/',
        element: <Layout />,
        children: [
            { index: true, element: <HomePage /> }, // /
            { path: 'login', element: <LoginPage /> }, // /login
            { path: 'register', element: <RegisterPage /> },
            {
                element: <PrivateRoute />,
                children: [
                    { path: 'entries', element: <EntriesPage /> },
                    { path: 'watchlist', element: <WatchlistPage /> },
                    { path: 'entries/:id', element: <EntryDetailsPage /> },
                ],
            },
            { path: '*', element: <NotFoundPage /> },
        ],
    },
]);
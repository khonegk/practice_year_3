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
import { CatalogPage } from '../pages/CatalogPage';
import { TitleDetailsPage } from '../pages/TitleDetailsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { PeoplePage } from '../pages/PeoplePage';

export const router = createBrowserRouter([
    {
        path: '/',
        element: <Layout />,
        children: [
            { index: true, element: <HomePage /> }, // /
            { path: 'login', element: <LoginPage /> }, // /login
            { path: 'register', element: <RegisterPage /> },
            { path: 'profile/:username', element: <ProfilePage /> },
            { path: 'people', element: <PeoplePage /> },
            {
                element: <PrivateRoute />,
                children: [
                    { path: 'entries', element: <EntriesPage /> },
                    { path: 'profile', element: <ProfilePage /> },
                    { path: 'watchlist', element: <WatchlistPage /> },
                    { path: 'catalog', element: <CatalogPage /> },
                    { path: 'catalog/:genre', element: <CatalogPage /> },
                    { path: 'titles/:id', element: <TitleDetailsPage /> },
                    { path: 'entries/:id', element: <EntryDetailsPage /> },
                ],
            },
            { path: '*', element: <NotFoundPage /> },
        ],
    },
]);

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RESET_PASSWORD_PATH } from './auth/AuthContext';
import { LibraryProvider } from './lib/LibraryContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import Overview from './pages/Overview';
import BooksList from './pages/BooksList';
import Authors from './pages/Authors';
import Bookshelf from './pages/Bookshelf';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          {/* Outside ProtectedRoute: a recovery link must render this even
              before AuthContext has turned the URL token into a session. */}
          <Route path={RESET_PASSWORD_PATH} element={<ResetPassword />} />
          <Route
            element={
              <ProtectedRoute>
                <LibraryProvider>
                  <Layout />
                </LibraryProvider>
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Overview />} />
            <Route path="/livros" element={<BooksList />} />
            <Route path="/autores" element={<Authors />} />
            <Route path="/estante" element={<Bookshelf />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

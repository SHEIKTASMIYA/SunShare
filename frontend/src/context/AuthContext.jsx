import { useState, useCallback, useEffect } from 'react';
import { AuthContext } from './contexts';
import { authService } from '../services/authService';
import { userService } from '../services/userService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [usersList, setUsersList] = useState([]);
  const [authLoading, setAuthLoading] = useState(() => Boolean(authService.getCurrentUser()?.userId));

  const refreshUsers = useCallback(async (roleOverride) => {
    try {
      const activeRole = roleOverride || authService.getCurrentUser()?.role;
      if (activeRole === 'COORDINATOR') {
        const list = await userService.getAll();
        setUsersList(Array.isArray(list) ? list : []);
        return list;
      }
      const directory = await userService.getDirectory();
      const normalized = Array.isArray(directory)
        ? directory.map((u) => ({
            userId: u.userId,
            displayName: u.displayName,
            fullName: u.displayName,
          }))
        : [];
      setUsersList(normalized);
      return normalized;
    } catch {
      return [];
    }
  }, []);

  // Revalidate current session against MySQL on initial load
  useEffect(() => {
    let active = true;
    const cached = authService.getCurrentUser();
    if (!cached?.userId) {
      return undefined;
    }

    (async () => {
      try {
        const fresh = await userService.getById(cached.userId);
        if (!active) return;
        if (!fresh || fresh.accountStatus !== 'ACTIVE') {
          authService.logout();
          setUser(null);
        } else {
          authService.saveSessionUser(fresh);
          setUser(fresh);
          await refreshUsers(fresh.role);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 404 || err.status === 401 || err.status === 403) {
          authService.logout();
          setUser(null);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshUsers]);

  const login = useCallback(
    async (credentials) => {
      const signedInUser = await authService.login(credentials);
      setUser(signedInUser);
      await refreshUsers(signedInUser?.role);
      return signedInUser;
    },
    [refreshUsers]
  );

  const register = useCallback(
    async (payload) => {
      const createdUser = await authService.register(payload);
      setUser(createdUser);
      await refreshUsers(createdUser?.role);
      return { user: createdUser };
    },
    [refreshUsers]
  );

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setUsersList([]);
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!user) return null;
      await userService.update(user.userId, {
        fullName: updates.fullName ?? user.fullName,
        email: updates.email ?? user.email,
        phoneNumber: updates.phoneNumber !== undefined ? updates.phoneNumber : user.phoneNumber,
        role: user.role,
      });
      const fresh = await userService.getById(user.userId);
      authService.saveSessionUser(fresh);
      setUser(fresh);
      await refreshUsers();
      return fresh;
    },
    [user, refreshUsers]
  );

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      if (!user) throw new Error('Not authenticated.');
      await userService.changePassword(user.userId, { currentPassword, newPassword });
      return true;
    },
    [user]
  );

  const updateManagedUser = useCallback(
    async (userId, updates) => {
      const target = usersList.find((u) => u.userId === Number(userId));
      if (updates.accountStatus) {
        await userService.updateStatus(userId, updates.accountStatus);
      }
      if (updates.fullName || updates.email || updates.phoneNumber || updates.role) {
        await userService.update(userId, {
          fullName: updates.fullName ?? target?.fullName,
          email: updates.email ?? target?.email,
          phoneNumber: updates.phoneNumber !== undefined ? updates.phoneNumber : target?.phoneNumber,
          role: updates.role ?? target?.role,
        });
      }
      await refreshUsers();
    },
    [usersList, refreshUsers]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        usersList,
        authLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        updateManagedUser,
        refreshUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

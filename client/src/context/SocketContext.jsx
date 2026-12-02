import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [latestNotification, setLatestNotification] = useState(null);
  const [earnedXPAlert, setEarnedXPAlert] = useState(null);

  useEffect(() => {
    if (!user || !user._id) {
      if (socket) socket.disconnect();
      return;
    }

    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      // Join both user ID room and user:${userId} room for private class notifications
      newSocket.emit('join_room', user._id);
      newSocket.emit('join_room', `user:${user._id}`);
    });

    newSocket.on('notification:new', (notif) => {
      setLatestNotification(notif);
    });

    newSocket.on('notification', (notif) => {
      setLatestNotification(notif);
    });

    newSocket.on('xp_earned', (data) => {
      setEarnedXPAlert(data);
    });

    newSocket.on('badge_earned', (data) => {
      setLatestNotification({
        title: 'New Badge Unlocked! 🏆',
        message: data.badge?.name || 'Achievement Unlocked',
      });
    });

    setSocket(newSocket);

    return () => newSocket.disconnect();
  }, [user?._id]);

  return (
    <SocketContext.Provider
      value={{ socket, latestNotification, setLatestNotification, earnedXPAlert, setEarnedXPAlert }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

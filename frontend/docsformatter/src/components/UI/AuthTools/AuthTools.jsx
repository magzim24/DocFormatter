// src/components/UI/AuthTools/AuthTools.jsx
import React, { useState, useRef } from 'react';
import classes from './AuthTools.module.css';
import loginicon from "../../../assets/icons/login.svg"; // иконка входа
import logoutIcon from "../../../assets/icons/logout.svg"; // иконка выхода
import { useEditor } from '../../../hooks/SuperDocContext';
import { useClickOutside } from '../../../hooks/useClickOutside';

export default function AuthTools() {
  const { token, setToken, currentUsername, setCurrentUsername } = useEditor();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const wrapperRef = useRef(null);
  useClickOutside(wrapperRef, () => setIsOpen(false));

  const handleAuth = async () => {
    setError('');
    const endpoint = isLoginMode ? '/api/login' : '/api/register';

    try {
      const response = await fetch(`http://127.0.0.1:8000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      console.log('Ответ сервера:', response.status, await response.clone().text()); // дебаг в консоль

      const data = await response.json();

      if (response.ok) {
        if (isLoginMode) {
          if (data.access_token) {
            setToken(data.access_token);
            setCurrentUsername(username);
            localStorage.setItem('token', data.access_token);
            localStorage.setItem('username', username);
          } else {
            setError('Нет токена в ответе');
          }
        } else {
          setIsLoginMode(true);
          setError('');
          alert('Регистрация успешна, войдите');
        }
        setIsOpen(false);
      } else {
        setError(data.detail || 'Ошибка сервера');
      }
    } catch (err) {
      console.error('Ошибка сети:', err);
      setError('Сервер недоступен');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setCurrentUsername(null);
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setIsOpen(false);
  };

  return (
    <div className={classes.wrapper} ref={wrapperRef}>
      <button
        className={classes.trigger_btn}
        onClick={() => setIsOpen(!isOpen)}
      >
        {token ? (
          <span className={classes.username}>{<img src={loginicon} className={classes.icon}></img> || 'Профиль'}</span>
        ) : (
          <img src={loginicon} alt="Войти" className={classes.icon} />
        )}
      </button>

      {isOpen && (
        <div className={classes.dropdown}>
          {token ? (
            <div className={classes.auth_item} onClick={handleLogout}>
              <img src={logoutIcon} alt="Выйти" className={classes.item_icon} />
              <span>Выйти</span>
            </div>
          ) : (
            <div className={classes.form}>
              <h4 className={classes.form_title}>{isLoginMode ? 'Вход' : 'Регистрация'}</h4>
              <input
                type="text"
                placeholder="Логин"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={classes.input}
              />
              <input
                type="password"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={classes.input}
              />
              {error && <p className={classes.error}>{error}</p>}
              <button onClick={handleAuth} className={classes.auth_btn}>
                {isLoginMode ? 'Войти' : 'Зарегистрироваться'}
              </button>
              <p className={classes.switch_link} onClick={() => setIsLoginMode(!isLoginMode)}>
                {isLoginMode ? 'Регистрация' : 'Вход'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
import { useEffect } from 'react';

export const useClickOutside = (ref, callback, enabled = true) => {
    useEffect(() => {
        if(!enabled) return;
        const handleClick = (event) => {
            if (ref.current && !ref.current.contains(event.target)) {
                callback();
            }
        };

        document.addEventListener('mousedown', handleClick);
        return () => {
            document.removeEventListener('mousedown', handleClick);
        };
    }, [ref, callback]);
};
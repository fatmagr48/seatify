import { createContext, useContext, useState, useCallback } from 'react';
import { CloseIcon } from '../components/ui/Icon';

const ToastContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'success') => {
        const id = Date.now();
        setToasts((prev) => [...prev, { id, message, type }]);
        
        // Auto-remove after 4 seconds
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4000);
    }, []);

    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <ul className="sf-toasts" aria-live="polite" aria-relevant="additions">
                {toasts.map((t) => (
                    <li key={t.id} className={`sf-toast${t.type === 'error' ? ' sf-toast--error' : ''}`} role={t.type === 'error' ? 'alert' : 'status'}>
                        <span className="sf-toast__mark" aria-hidden="true" />
                        <div>
                            <span className="sf-toast__label">{t.type === 'error' ? 'Error' : 'Done'}</span>
                            {t.message}
                        </div>
                        <button type="button" className="sf-toast__close" onClick={() => removeToast(t.id)} aria-label="Dismiss notification">
                            <CloseIcon width={16} height={16} />
                        </button>
                    </li>
                ))}
            </ul>
        </ToastContext.Provider>
    );
};

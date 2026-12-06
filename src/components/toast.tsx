import { BoltIcon } from "./icons";

export type ToastState = { message: string; serial: number; isOn: boolean };

/** A pill under the header. It stays mounted so it can fade out; a repeat call nudges it. */
export function Toast({ toast }: { toast: ToastState }) {
    let className = "toast";
    if (toast.isOn) className += " is-on";
    // two class names with the same animation, so every repeat call restarts it
    if (toast.serial > 1) className += toast.serial % 2 ? " is-nudged" : " is-nudged-again";
    return (
        <div className={className} role="status" aria-live="polite">
            <span className="toast-icon">
                <BoltIcon strokeWidth={2.2} />
            </span>
            <span>{toast.message}</span>
        </div>
    );
}

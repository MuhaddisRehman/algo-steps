import { InfoIcon } from "./icons";

type ToastProps = { message: string | null };

/** A pill at the top of the screen; the parent clears `message` after a moment. */
export function Toast({ message }: ToastProps) {
    if (!message) return null;
    return (
        <div className="toast" role="status" key={message}>
            <InfoIcon size={15} />
            {message}
        </div>
    );
}

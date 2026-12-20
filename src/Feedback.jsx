export function Loading({ message = 'Loading...' }) {
    return (
        <div className="text-center py-4" role="status">
            <div
                className="spinner-border text-success"
                aria-hidden="true"
            ></div>

            <p className="text-secondary mt-2">
                {message}
            </p>
        </div>
    );
}

export function ErrorMessage({ message }) {
    return (
        <div className="alert alert-danger" role="alert">
            {message}
        </div>
    );
}

export function SuccessMessage({ message }) {
    return (
        <div className="alert alert-success" role="status">
            {message}
        </div>
    );
}

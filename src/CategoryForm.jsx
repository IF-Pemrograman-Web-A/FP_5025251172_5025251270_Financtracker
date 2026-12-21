import { useState } from 'react';

const ICONS = [
    'bi-cup-hot',
    'bi-cart3',
    'bi-car-front',
    'bi-house',
    'bi-heart-pulse',
    'bi-briefcase',
    'bi-wallet2',
    'bi-gift'
];

function CategoryForm({ category, onSubmit, onCancel, saving }) {
    const [name, setName] = useState(category?.name || '');
    const [kind, setKind] = useState(category?.kind || 'expense');
    const [icon, setIcon] = useState(category?.icon || ICONS[0]);

    function handleSubmit(event) {
        event.preventDefault();

        onSubmit({
            name: name.trim(),
            kind,
            icon
        });
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="mb-3">
                <label htmlFor="category-name" className="form-label">
                    Category Name
                </label>

                <input
                    id="category-name"
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    maxLength={100}
                    required
                />
            </div>

            <div className="mb-3">
                <label htmlFor="category-kind" className="form-label">
                    Category Type
                </label>

                <select
                    id="category-kind"
                    className="form-select"
                    value={kind}
                    onChange={event => setKind(event.target.value)}
                >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                </select>
            </div>

            <div className="mb-4">
                <label htmlFor="category-icon" className="form-label">
                    Choose Icon
                </label>

                <select
                    id="category-icon"
                    className="form-select"
                    value={icon}
                    onChange={event => setIcon(event.target.value)}
                >
                    {ICONS.map(item => (
                        <option key={item} value={item}>
                            {item.replace('bi-', '').replaceAll('-', ' ')}
                        </option>
                    ))}
                </select>

                <div className="category-icon-preview mt-3">
                    <i className={`bi ${icon}`} aria-hidden="true"></i>
                    <span>Icon preview</span>
                </div>
            </div>

            <div className="d-flex justify-content-end gap-2">
                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="btn btn-success"
                    disabled={saving}
                >
                    {saving
                        ? 'Saving...'
                        : category
                            ? 'Save Changes'
                            : 'Add Category'}
                </button>
            </div>
        </form>
    );
}
export default CategoryForm;
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import CategoryForm from './CategoryForm.jsx';
import {
    Loading,
    ErrorMessage,
    SuccessMessage
} from './Feedback.jsx';

// Convert stored icons into Bootstrap Icons
function getCategoryStyle(category) {
    const icon = String(category.icon || '').trim();

    const styles = {
        'shopping-cart': {
            icon: 'bi-cart3',
            color: 'icon-yellow'
        },
        'wallet': {
            icon: 'bi-briefcase',
            color: 'icon-pink'
        },
        'gift': {
            icon: 'bi-gift',
            color: 'icon-purple'
        },
        'food': {
            icon: 'bi-cup-hot',
            color: 'icon-yellow'
        },
        'transport': {
            icon: 'bi-bus-front',
            color: 'icon-blue'
        },
        'home': {
            icon: 'bi-house',
            color: 'icon-brown'
        },
        'bi-cart3': {
            icon: 'bi-cart3',
            color: 'icon-yellow'
        },
        'bi-briefcase': {
            icon: 'bi-briefcase',
            color: 'icon-pink'
        }
    };

    if (Object.prototype.hasOwnProperty.call(styles, icon)) {
        return styles[icon];
    }

    return {
        icon: icon.startsWith('bi-')
            ? icon
            : category.kind === 'income'
                ? 'bi-briefcase'
                : 'bi-tag',

        color: category.kind === 'income'
            ? 'icon-pink'
            : 'icon-yellow'
    };
}

function Categories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    // Load categories from the database
    const loadCategories = useCallback(() => {
        return apiRequest('/categories.php')
            .then(response => {
                setError('');
                setCategories(response.categories || []);
            })
            .catch(err => {
                setError(err.message);
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    // Open add category form
    function openAddForm() {
        setSelectedCategory(null);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    // Open edit category form
    function openEditForm(category) {
        setSelectedCategory(category);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    // Add or update category
    async function handleSave(formData) {
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (selectedCategory) {
                await apiRequest('/categories.php', {
                    method: 'PUT',
                    params: {
                        id: selectedCategory.id
                    },
                    body: formData
                });

                setSuccess(
                    'Category updated successfully.'
                );
            } else {
                await apiRequest('/categories.php', {
                    method: 'POST',
                    body: formData
                });

                setSuccess(
                    'Category created successfully.'
                );
            }

            setShowForm(false);
            setSelectedCategory(null);

            await loadCategories();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    // Delete category
    async function handleDelete(category) {
        const confirmed = window.confirm(
            `Delete category "${category.name}"?`
        );

        if (!confirmed) return;

        setError('');
        setSuccess('');

        try {
            await apiRequest('/categories.php', {
                method: 'DELETE',
                params: {
                    id: category.id
                }
            });

            setSuccess(
                'Category deleted successfully.'
            );

            await loadCategories();

        } catch (err) {
            setError(err.message);
        }
    }

    // Loading state
    if (loading) {
        return (
            <Loading message="Loading categories..." />
        );
    }

    return (
        <section
            id="categories"
            className="finance-card"
        >

            {/* Category header */}

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">

                <div>
                    <h2 className="section-heading mb-1">
                        Categories
                    </h2>

                    <p className="text-secondary small mb-0">
                        Organize your income and expenses.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn wallet-add-btn"
                    onClick={openAddForm}
                >
                    <i className="bi bi-plus-lg me-1"></i>
                    Add Category
                </button>

            </div>

            {/* Feedback messages */}

            {error && (
                <ErrorMessage message={error} />
            )}

            {success && (
                <SuccessMessage message={success} />
            )}

            {/* Category groups */}

            <div className="category-grid">

                {['expense', 'income'].map(kind => {
                    const items = categories.filter(
                        category => category.kind === kind
                    );

                    return (
                        <div
                            className="category-group"
                            key={kind}
                        >

                            <h3 className="category-heading">
                                {kind === 'expense'
                                    ? 'Expenses'
                                    : 'Income'}
                            </h3>

                            <div className="category-list dashboard-list">

                                {items.length === 0 ? (
                                    <p className="text-secondary small mb-0">
                                        No categories yet.
                                    </p>
                                ) : (
                                    items.map(category => {
                                        const style =
                                            getCategoryStyle(category);

                                        return (
                                            <div
                                                className="finance-item"
                                                key={category.id}
                                            >

                                                {/* Category icon */}

                                                <div
                                                    className={`item-icon ${style.color}`}
                                                >
                                                    <i
                                                        className={`bi ${style.icon}`}
                                                        aria-hidden="true"
                                                    ></i>
                                                </div>

                                                {/* Category name */}

                                                <div className="item-details">
                                                    <div className="item-name">
                                                        {category.name}
                                                    </div>
                                                </div>

                                                {/* Edit and delete actions */}

                                                <div className="wallet-actions">

                                                    <button
                                                        type="button"
                                                        className="wallet-action-btn"
                                                        onClick={() =>
                                                            openEditForm(category)
                                                        }
                                                        aria-label={`Edit ${category.name}`}
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="wallet-action-btn wallet-delete-btn"
                                                        onClick={() =>
                                                            handleDelete(category)
                                                        }
                                                        aria-label={`Delete ${category.name}`}
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </button>

                                                </div>

                                            </div>
                                        );
                                    })
                                )}

                            </div>

                        </div>
                    );
                })}

            </div>

            {/* Add and edit category modal */}

            {showForm && (
                <div className="wallet-modal-backdrop">

                    <div
                        className="wallet-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="category-form-title"
                    >

                        <div className="d-flex justify-content-between align-items-center mb-4">

                            <h2
                                className="h5 mb-0"
                                id="category-form-title"
                            >
                                {selectedCategory
                                    ? 'Edit Category'
                                    : 'Add Category'}
                            </h2>

                            <button
                                type="button"
                                className="btn-close"
                                onClick={() => {
                                    setShowForm(false);
                                    setSelectedCategory(null);
                                }}
                                disabled={saving}
                                aria-label="Close"
                            ></button>

                        </div>

                        <CategoryForm
                            key={selectedCategory?.id ?? 'new'}
                            category={selectedCategory}
                            onSubmit={handleSave}
                            onCancel={() => {
                                setShowForm(false);
                                setSelectedCategory(null);
                            }}
                            saving={saving}
                        />

                    </div>

                </div>
            )}

        </section>
    );
}

export default Categories;
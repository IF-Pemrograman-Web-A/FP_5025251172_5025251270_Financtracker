import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import CategoryForm from './CategoryForm.jsx';
import {
    Loading,
    ErrorMessage,
    SuccessMessage
} from './Feedback.jsx';

function Categories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);

    const loadCategories = useCallback(async () => {
        try {
            const response = await apiRequest('/categories.php');

            setError('');
            setCategories(response.categories || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    function openAddForm() {
        setSelectedCategory(null);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    function openEditForm(category) {
        setSelectedCategory(category);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    async function handleSave(formData) {
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (selectedCategory) {
                await apiRequest('/categories.php', {
                    method: 'PUT',
                    params: { id: selectedCategory.id },
                    body: formData
                });
                setSuccess('Category updated successfully.');
            } else {
                await apiRequest('/categories.php', {
                    method: 'POST',
                    body: formData
                });
                setSuccess('Category created successfully.');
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
                params: { id: category.id }
            });
            setSuccess('Category deleted successfully.');
            await loadCategories();
        } catch (err) {
            setError(err.message);
        }
    }

    if (loading) {
        return <Loading message="Loading categories..." />;
    }

    return (
        <section id="categories">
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
                    className="btn btn-success"
                    onClick={openAddForm}
                >
                    <i className="bi bi-plus-lg me-2"></i>
                    Add Category
                </button>
            </div>

            {error && <ErrorMessage message={error} />}
            {success && <SuccessMessage message={success} />}

            {['expense', 'income'].map(kind => {
                const items = categories.filter(
                    category => category.kind === kind
                );

                return (
                    <div className="finance-card mb-3" key={kind}>
                        <h3 className="section-heading">
                            {kind === 'expense' ? 'Expenses' : 'Income'}
                        </h3>

                        {items.length === 0 ? (
                            <p className="text-secondary mb-0">
                                No categories yet.
                            </p>
                        ) : (
                            items.map(category => (
                                <div className="finance-item" key={category.id}>
                                    <div className={`item-icon ${
                                        kind === 'income'
                                            ? 'icon-green'
                                            : 'icon-pink'
                                    }`}>
                                        <i
                                            className={`bi ${category.icon || 'bi-tag'}`}
                                            aria-hidden="true"
                                        ></i>
                                    </div>

                                    <div className="item-details">
                                        <div className="item-name">
                                            {category.name}
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn btn-light btn-sm"
                                        onClick={() => openEditForm(category)}
                                        aria-label={`Edit ${category.name}`}
                                    >
                                        <i className="bi bi-pencil"></i>
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={() => handleDelete(category)}
                                        aria-label={`Delete ${category.name}`}
                                    >
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                );
            })}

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
import React from 'react';
import { Form, Spinner } from 'react-bootstrap';

const CustomSelect = ({
    label,
    name,
    value,
    onChange,
    options = [],
    loading = false,
    placeholder = "Sélectionner...",
    required = false,
    disabled = false,
    className = ""
}) => {
    return (
        <Form.Group className={`mb-3 ${className}`}>
            {label && (
                <Form.Label style={{ color: '#007bff', fontWeight: '600' }}>
                    {label} {required && <span style={{ color: '#dc3545' }}>*</span>}
                </Form.Label>
            )}
            <Form.Select
                name={name}
                value={value}
                onChange={onChange}
                required={required}
                disabled={disabled || loading}
                style={{
                    borderColor: '#007bff',
                    borderRadius: '8px',
                    boxShadow: '0 2px 4px rgba(0,123,255,0.1)'
                }}
            >
                {/* option must contain plain text only (no div/span) to avoid invalid HTML */}
                <option value="">{loading ? 'Chargement...' : placeholder}</option>
                {options.map((option) => (
                    <option
                        key={option.value || option.codart || option.id}
                        value={option.value || option.codart || option.id}
                    >
                        {option.label || option.designation || option.nom || option}
                    </option>
                ))}
            </Form.Select>
        </Form.Group>
    );
};

export default CustomSelect;
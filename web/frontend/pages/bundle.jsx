import React, { useState, useEffect } from 'react';
import {
  Page,
  Layout,
  Card,
  DataTable,
  Badge,
  Button,
  ButtonGroup,
  Text,
  Box,
  Modal,
  FormLayout,
  TextField,
  Select,
  Spinner,
  Toast,
  Autocomplete,
  Tag,
} from '@shopify/polaris';

export default function BundleDashboard() {
  const [bundles, setBundles] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBundle, setEditingBundle] = useState(null);
  const [bundleName, setBundleName] = useState('');
  const [bundleType, setBundleType] = useState('fixed');
  const [discount, setDiscount] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [searchValue, setSearchValue] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastActive, setToastActive] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const toggleToast = () => setToastActive((active) => !active);

  useEffect(() => {
    fetchBundles();
    fetchProducts();
  }, []);

  const fetchBundles = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/bundles');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      setBundles(Array.isArray(data) ? data : []);
    } catch (err) {
      setToastMsg(`Failed to load bundles: ${err.message}`);
      setToastActive(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products/all');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      setProducts(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setToastMsg(`Failed to load products: ${err.message}`);
      setToastActive(true);
    }
  };

  const resetForm = () => {
    setBundleName('');
    setDiscount('');
    setBundleType('fixed');
    setSelectedProducts([]);
    setSearchValue('');
    setEditingBundle(null);
  };

  const handleOpenModal = (bundle = null) => {
    if (bundle) {
      setEditingBundle(bundle);
      setBundleName(bundle.name);
      setBundleType(bundle.type);
      setDiscount(bundle.discount.toString());
      setSelectedProducts(bundle.productIds || []);
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    resetForm();
  };

  const handleCreateOrUpdateBundle = async () => {
    if (!bundleName.trim()) {
      setToastMsg('Bundle name is required');
      setToastActive(true);
      return;
    }

    if (!discount || isNaN(discount) || parseFloat(discount) <= 0) {
      setToastMsg('Enter a valid discount percentage');
      setToastActive(true);
      return;
    }

    const productIds = selectedProducts.length > 0
      ? selectedProducts
      : products.slice(0, 3).map((p) => p.id.toString());

    const bundleData = {
      name: bundleName.trim(),
      type: bundleType,
      discount: parseFloat(discount),
      productIds,
    };

    try {
      const url = editingBundle ? `/api/bundles/${editingBundle._id}` : '/api/bundles';
      const method = editingBundle ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bundleData),
      });

      if (res.ok) {
        setAlertMessage(editingBundle ? 'Bundle updated!' : 'Bundle created!');
        setShowAlertModal(true);
        handleCloseModal();
        fetchBundles();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Error saving bundle');
      }
    } catch (err) {
      setToastMsg(err.message);
      setToastActive(true);
    }
  };

  const confirmDelete = (id) => {
    setDeleteConfirmId(id);
    setShowDeleteConfirm(true);
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/bundles/${deleteConfirmId}`, { method: 'DELETE' });
      if (res.ok) {
        setBundles(bundles.filter((b) => b._id !== deleteConfirmId));
        setAlertMessage('Bundle deleted successfully!');
        setShowAlertModal(true);
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Delete failed');
      }
    } catch (err) {
      setToastMsg(err.message);
      setToastActive(true);
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleStatusToggle = async (bundle) => {
    const newStatus = bundle.status === 'Active' ? 'Draft' : 'Active';
    try {
      const res = await fetch(`/api/bundles/${bundle._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchBundles();
        setAlertMessage(`Bundle ${newStatus.toLowerCase()} successfully!`);
        setShowAlertModal(true);
      } else {
        throw new Error('Failed to update status');
      }
    } catch (err) {
      setToastMsg(err.message);
      setToastActive(true);
    }
  };

  const bundleRows = bundles.map((bundle) => [
    bundle.name,
    `${(bundle.productIds || []).length} products`,
    <Badge status={bundle.status === 'Active' ? 'success' : 'attention'} key={`status-${bundle._id}`}>
      {bundle.status}
    </Badge>,
    `${bundle.discount}%`,
    bundle.orders || 0,
    bundle.revenue || '$0.00',
    bundle.conversion || '0%',
    <ButtonGroup key={`actions-${bundle._id}`}>
      <Button size="slim" onClick={() => handleStatusToggle(bundle)}>
        {bundle.status === 'Active' ? 'Deactivate' : 'Activate'}
      </Button>
      <Button size="slim" onClick={() => handleOpenModal(bundle)}>Edit</Button>
      <Button size="slim" destructive onClick={() => confirmDelete(bundle._id)}>Delete</Button>
    </ButtonGroup>,
  ]);

  const productOptions = products.map((product) => ({
    label: product.title,
    value: product.id.toString(),
  }));

  const selectedTags = selectedProducts.map((id) => {
    const product = products.find((p) => p.id.toString() === id);
    return product ? product.title : id;
  });

  return (
    <Page
      title="Bundle App Dashboard"
      primaryAction={{ content: 'Create Bundle', onAction: () => handleOpenModal() }}
    >
      {toastActive && <Toast content={toastMsg} error onDismiss={toggleToast} />}

      <Modal
        open={showAlertModal}
        onClose={() => setShowAlertModal(false)}
        title="Success"
        primaryAction={{ content: 'OK', onAction: () => setShowAlertModal(false) }}
      >
        <Modal.Section><Text>{alertMessage}</Text></Modal.Section>
      </Modal>

      <Modal
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Confirm Delete"
        primaryAction={{ content: 'Delete', destructive: true, onAction: handleDelete }}
        secondaryActions={[{ content: 'Cancel', onAction: () => setShowDeleteConfirm(false) }]}
      >
        <Modal.Section><Text>Are you sure you want to delete this bundle?</Text></Modal.Section>
      </Modal>

      <Layout>
        <Layout.Section>
          <Card>
            <Box padding="400">
              {loading ? (
                <div style={{ textAlign: 'center' }}>
                  <Spinner accessibilityLabel="Loading bundles" size="large" />
                  <Text>Loading bundles...</Text>
                </div>
              ) : bundles.length === 0 ? (
                <Text>No bundles found. Create your first bundle to get started!</Text>
              ) : (
                <DataTable
                  columnContentTypes={['text', 'text', 'text', 'text', 'numeric', 'text', 'text', 'text']}
                  headings={['Bundle Name', 'Products', 'Status', 'Discount', 'Orders', 'Revenue', 'Conversion', 'Actions']}
                  rows={bundleRows}
                />
              )}
            </Box>
          </Card>
        </Layout.Section>
      </Layout>

      {/* Create/Edit Bundle Modal */}
      <Modal
        open={showModal}
        onClose={handleCloseModal}
        title={editingBundle ? 'Edit Bundle' : 'Create New Bundle'}
        primaryAction={{
          content: editingBundle ? 'Update Bundle' : 'Create Bundle',
          onAction: handleCreateOrUpdateBundle,
        }}
        secondaryActions={[{ content: 'Cancel', onAction: handleCloseModal }]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Bundle Name"
              value={bundleName}
              onChange={setBundleName}
              autoComplete="off"
              requiredIndicator
            />
            <Select
              label="Bundle Type"
              options={[
                { label: 'Fixed Bundle', value: 'fixed' },
                { label: 'Mix & Match', value: 'mix' },
                { label: 'Volume Discount', value: 'volume' },
              ]}
              value={bundleType}
              onChange={setBundleType}
            />
            <TextField
              label="Discount"
              type="number"
              value={discount}
              onChange={setDiscount}
              suffix="%"
              autoComplete="off"
              requiredIndicator
              min="0.01"
              max="100"
              step="0.01"
            />
            {products.length > 0 ? (
              <>
                <Autocomplete
                  allowMultiple
                  options={productOptions}
                  selected={selectedProducts}
                  textField={
                    <Autocomplete.TextField
                      onChange={setSearchValue}
                      label="Select Products"
                      value={searchValue}
                      placeholder="Search products"
                    />
                  }
                  onSelect={setSelectedProducts}
                  listTitle="Products"
                />
                <Box paddingBlockStart="200">
                  {selectedTags.map((tag, index) => (
                    <Tag key={index} onRemove={() => {
                      const updated = [...selectedProducts];
                      updated.splice(index, 1);
                      setSelectedProducts(updated);
                    }}>
                      {tag}
                    </Tag>
                  ))}
                </Box>
              </>
            ) : (
              <Spinner accessibilityLabel="Loading products" size="small" />
            )}
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

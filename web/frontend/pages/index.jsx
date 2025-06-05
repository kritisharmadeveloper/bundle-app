import React, { useEffect, useState } from "react";
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  Stack,
  ResourceList,
  Avatar,
  Thumbnail,
  Banner,
  Heading,
  SkeletonBodyText,
  SkeletonDisplayText,
  SkeletonPage,
  Box
} from "@shopify/polaris";

const Dashboard = () => {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState(0);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [productsRes, customersRes] = await Promise.all([
          fetch("/api/products/all"),
          fetch("/api/customers/all")
        ]);

        const productsData = await productsRes.json();
        const customersData = await customersRes.json();

        setProducts(productsData.data || []);
        setCustomers(customersData.data || []);

        // Calculate total sales
        const totalSales = productsData.data.reduce((acc, product) => {
          return acc + product.variants.reduce((sum, variant) => sum + (variant.price * variant.inventory_quantity), 0);
        }, 0);
        setSales(totalSales);

        // Set Inventory data
        const inventoryData = productsData.data.map((product) => ({
          title: product.title,
          variants: product.variants,
          image: product.images[0] ? product.images[0].src : "https://via.placeholder.com/100"
        }));
        setInventory(inventoryData);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  if (loading) {
    return (
      <SkeletonPage primaryAction>
        <Layout>
          <Layout.Section>
            <Card sectioned>
              <SkeletonDisplayText size="large" />
              <SkeletonBodyText />
            </Card>
          </Layout.Section>
        </Layout>
      </SkeletonPage>
    );
  }

  return (
    <Page title="Welcome back 👋">
      <Layout>

        {/* Welcome Message */}
        <Layout.Section>
          <Banner
            title="Welcome to your Shopify App Dashboard!"
            status="info"
            action={{ content: "Learn more", onAction: () => {} }}
          >
            <p>
              Here you can view your store performance, manage customers, orders, and products.
            </p>
          </Banner>
        </Layout.Section>

        {/* Summary Cards */}
        <Layout.Section>
          <Layout>
            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <Text color="subdued">📦 Total Products</Text>
                  <Heading>{products.length}</Heading>
                </Stack>
              </Card>
            </Layout.Section>

            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <Text color="subdued">💰 Total Sales</Text>
                  <Heading>${sales.toFixed(2)}</Heading>
                </Stack>
              </Card>
            </Layout.Section>

            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <Text color="subdued">👥 Customers</Text>
                  <Heading>{customers.length}</Heading>
                </Stack>
              </Card>
            </Layout.Section>
          </Layout>
        </Layout.Section>

        {/* Product Inventory */}
        <Layout.Section>
          <Card title="Product Inventory Overview" sectioned>
            <ResourceList
              items={inventory}
              renderItem={(item) => {
                return (
                  <ResourceList.Item id={item.title}>
                    <Stack>
                      <Thumbnail
                        source={item.image || "https://via.placeholder.com/100"}
                        alt={item.title}
                        size="small"
                      />
                      <Stack.Item fill>
                        <Text variant="bodyMd" fontWeight="medium">{item.title}</Text>
                        {item.variants.map((variant, index) => (
                          <Text key={index} color="subdued">
                            {variant.title}: {variant.inventory_quantity} in stock - ${variant.price}
                          </Text>
                        ))}
                      </Stack.Item>
                    </Stack>
                  </ResourceList.Item>
                );
              }}
            />
          </Card>
        </Layout.Section>

        {/* Customers List */}
        <Layout.Section>
          <Card title="Recent Customers" sectioned>
            <ResourceList
              items={customers.slice(0, 5)}
              renderItem={(customer) => {
                const { id, first_name, last_name, email, orders_count } = customer;
                return (
                  <ResourceList.Item id={id}>
                    <Stack>
                      <Avatar customer name={`${first_name} ${last_name}`} />
                      <Stack.Item fill>
                        <Text variant="bodyMd" fontWeight="medium">{first_name} {last_name}</Text>
                        <Text color="subdued">{email} • {orders_count} orders</Text>
                      </Stack.Item>
                    </Stack>
                  </ResourceList.Item>
                );
              }}
            />
          </Card>
        </Layout.Section>

      </Layout>
    </Page>
  );
};

export default Dashboard;

import React from 'react';
import { Card, TextContainer, Heading } from '@shopify/polaris';

const BundleManagementContent = () => {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
      <Card sectioned style={{ width: '80%', padding: '20px', margin: '0 auto' }}>
        <TextContainer>
          <Heading>Bundle Management</Heading>
          <p>
            Bundle management allows you to group products together and offer them as a package, giving your customers the ability to buy multiple items in a single transaction.
            You can create bundles of products, offer discounts, and track sales performance for each bundle.
          </p>
          <p>
            Shopify provides various ways to manage bundles, whether it's through apps or custom code. 
            You can define bundle prices, track inventory, and even offer special promotions or discounts for bundles.
          </p>
          <Heading>Benefits of Bundle Management</Heading>
          <ul>
            <li>Increase Average Order Value (AOV) by offering packaged deals.</li>
            <li>Reduce inventory complexity by bundling related products.</li>
            <li>Attract more customers with exclusive offers and discounts.</li>
          </ul>
          <Heading>How to Get Started with Bundles</Heading>
          <p>
            To get started with bundle management, you'll need to choose an app or integrate bundle functionality with your store. 
            From there, you can begin creating bundles and offering discounts to your customers.
          </p>
          <p>
            Here are some helpful resources for learning more about bundle management:
          </p>
          <ul>
            <li><a href="https://www.shopify.com/tools" target="_blank" rel="noopener noreferrer">Shopify Tools</a></li>
            <li><a href="https://help.shopify.com/" target="_blank" rel="noopener noreferrer">Shopify Help Center</a></li>
          </ul>
        </TextContainer>
      </Card>
    </div>
  );
};

export default BundleManagementContent;

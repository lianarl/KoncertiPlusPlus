import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

const TicketPurchaseModule = buildModule('TicketPurchaseModule', (m) => {
  // Deploy TicketPurchase contract (brez argumentov v konstruktorju)
  const ticketPurchase = m.contract('TicketPurchase', [], {
    from: m.getAccount(0), // Uporabi prvi account (owner)
  });

  return { ticketPurchase };
});

export default TicketPurchaseModule;

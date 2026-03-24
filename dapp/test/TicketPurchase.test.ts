import { expect } from 'chai';
import { network } from 'hardhat';

const { ethers } = await network.connect();

describe('TicketPurchase', function () {
  // Helper za deployment
  async function deployTicketPurchaseFixture() {
    const [owner, buyer1, buyer2] = await ethers.getSigners();
    const ticketPurchase = await ethers.deployContract('TicketPurchase');

    return { ticketPurchase, owner, buyer1, buyer2 };
  }

  // ==================== DEPLOYMENT TESTS ====================

  describe('Deployment', function () {
    it('Should set the correct owner', async function () {
      const { ticketPurchase, owner } = await deployTicketPurchaseFixture();
      expect(await ticketPurchase.owner()).to.equal(owner.address);
    });

    it('Should initialize ticketCounter to 0', async function () {
      const { ticketPurchase } = await deployTicketPurchaseFixture();
      expect(await ticketPurchase.ticketCounter()).to.equal(0n);
    });
  });

  // ==================== PURCHASE TICKET TESTS ====================

  describe('purchaseTicket', function () {
    it('Should purchase ticket successfully (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      const concertId = '64c9d4e5f5g88c003g7e6f0b';
      const quantity = 2n;
      const payment = ethers.parseEther('0.5');

      await expect(
        ticketPurchase.connect(buyer1).purchaseTicket(concertId, quantity, {
          value: payment,
        }),
      )
        .to.emit(ticketPurchase, 'TicketPurchased')
        .withArgs(1n, buyer1.address, concertId, quantity, payment);

      expect(await ticketPurchase.ticketCounter()).to.equal(1n);

      const ticket = await ticketPurchase.getTicket(1n);
      expect(ticket.buyer).to.equal(buyer1.address);
      expect(ticket.concertId).to.equal(concertId);
      expect(ticket.quantity).to.equal(quantity);
      expect(ticket.amountPaid).to.equal(payment);
      expect(ticket.used).to.equal(false);
      expect(ticket.refunded).to.equal(false);
    });

    it('Should fail if payment is zero (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await expect(
        ticketPurchase.connect(buyer1).purchaseTicket('concert123', 1n, {
          value: 0n,
        }),
      ).to.be.revertedWith('Placilo je obvezno');
    });

    it('Should fail if quantity is 0 (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await expect(
        ticketPurchase.connect(buyer1).purchaseTicket('concert123', 0n, {
          value: ethers.parseEther('0.1'),
        }),
      ).to.be.revertedWith('Kolicina mora biti med 1 in 10');
    });

    it('Should fail if quantity exceeds 10 (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await expect(
        ticketPurchase.connect(buyer1).purchaseTicket('concert123', 11n, {
          value: ethers.parseEther('0.1'),
        }),
      ).to.be.revertedWith('Kolicina mora biti med 1 in 10');
    });

    it('Should fail if concertId is empty (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await expect(
        ticketPurchase.connect(buyer1).purchaseTicket('', 1n, {
          value: ethers.parseEther('0.1'),
        }),
      ).to.be.revertedWith('ConcertId je obvezen');
    });
  });

  // ==================== REFUND TICKET TESTS ====================

  describe('refundTicket', function () {
    it('Buyer should refund their own ticket (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      const payment = ethers.parseEther('0.5');
      await ticketPurchase.connect(buyer1).purchaseTicket('concert123', 2n, { value: payment });

      const balanceBefore = await ethers.provider.getBalance(buyer1.address);

      await expect(ticketPurchase.connect(buyer1).refundTicket(1n))
        .to.emit(ticketPurchase, 'TicketRefunded')
        .withArgs(1n, buyer1.address, payment);

      const ticket = await ticketPurchase.getTicket(1n);
      expect(ticket.refunded).to.equal(true);

      const balanceAfter = await ethers.provider.getBalance(buyer1.address);
      expect(balanceAfter).to.be.greaterThan(balanceBefore);
    });

    it('Owner should refund any ticket (POSITIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.3') });

      await expect(ticketPurchase.connect(owner).refundTicket(1n)).to.emit(
        ticketPurchase,
        'TicketRefunded',
      );

      const ticket = await ticketPurchase.getTicket(1n);
      expect(ticket.refunded).to.equal(true);
    });

    it('Should fail if ticket already refunded (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await ticketPurchase.connect(buyer1).refundTicket(1n);

      await expect(ticketPurchase.connect(buyer1).refundTicket(1n)).to.be.revertedWith(
        'Vstopnica je ze vrnjena',
      );
    });

    it('Should fail if ticket already used (NEGATIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await ticketPurchase.connect(owner).verifyTicket(1n);

      await expect(ticketPurchase.connect(buyer1).refundTicket(1n)).to.be.revertedWith(
        'Vstopnica je ze uporabljena',
      );
    });

    it('Should fail if not owner or buyer (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1, buyer2 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await expect(ticketPurchase.connect(buyer2).refundTicket(1n)).to.be.revertedWith(
        'Nimate pravice za vracilo',
      );
    });

    it('Should fail if ticket does not exist (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await expect(ticketPurchase.connect(buyer1).refundTicket(999n)).to.be.revertedWith(
        'Vstopnica ne obstaja',
      );
    });
  });

  // ==================== VERIFY TICKET TESTS ====================

  describe('verifyTicket', function () {
    it('Owner should verify ticket (POSITIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await expect(ticketPurchase.connect(owner).verifyTicket(1n))
        .to.emit(ticketPurchase, 'TicketVerified')
        .withArgs(1n, owner.address);

      const ticket = await ticketPurchase.getTicket(1n);
      expect(ticket.used).to.equal(true);
    });

    it('Should fail if not owner (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1, buyer2 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await expect(ticketPurchase.connect(buyer2).verifyTicket(1n)).to.be.revertedWithCustomError(
        ticketPurchase,
        'OwnableUnauthorizedAccount',
      );
    });

    it('Should fail if ticket already used (NEGATIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await ticketPurchase.connect(owner).verifyTicket(1n);

      await expect(ticketPurchase.connect(owner).verifyTicket(1n)).to.be.revertedWith(
        'Vstopnica je ze uporabljena',
      );
    });

    it('Should fail if ticket refunded (NEGATIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert123', 1n, { value: ethers.parseEther('0.2') });

      await ticketPurchase.connect(buyer1).refundTicket(1n);

      await expect(ticketPurchase.connect(owner).verifyTicket(1n)).to.be.revertedWith(
        'Vstopnica je vrnjena',
      );
    });
  });

  // ==================== WITHDRAW TESTS ====================

  describe('withdraw', function () {
    it('Owner should withdraw funds (POSITIVE)', async function () {
      const { ticketPurchase, owner, buyer1 } = await deployTicketPurchaseFixture();

      const payment1 = ethers.parseEther('0.5');
      const payment2 = ethers.parseEther('0.3');

      await ticketPurchase.connect(buyer1).purchaseTicket('concert1', 1n, { value: payment1 });
      await ticketPurchase.connect(buyer1).purchaseTicket('concert2', 1n, { value: payment2 });

      const contractBalance = await ticketPurchase.getContractBalance();
      expect(contractBalance).to.equal(payment1 + payment2);

      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);

      await expect(ticketPurchase.connect(owner).withdraw())
        .to.emit(ticketPurchase, 'FundsWithdrawn')
        .withArgs(owner.address, contractBalance);

      const newContractBalance = await ticketPurchase.getContractBalance();
      expect(newContractBalance).to.equal(0n);

      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerBalanceAfter).to.be.greaterThan(ownerBalanceBefore);
    });

    it('Should fail if not owner (NEGATIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert1', 1n, { value: ethers.parseEther('0.5') });

      await expect(ticketPurchase.connect(buyer1).withdraw()).to.be.revertedWithCustomError(
        ticketPurchase,
        'OwnableUnauthorizedAccount',
      );
    });

    it('Should fail if no funds (NEGATIVE)', async function () {
      const { ticketPurchase, owner } = await deployTicketPurchaseFixture();

      await expect(ticketPurchase.connect(owner).withdraw()).to.be.revertedWith(
        'Ni sredstev za dvig',
      );
    });
  });

  // ==================== VIEW FUNCTIONS TESTS ====================

  describe('View Functions', function () {
    it('Should get ticket details (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      const concertId = 'testConcert123';
      const quantity = 3n;
      const payment = ethers.parseEther('0.8');

      await ticketPurchase.connect(buyer1).purchaseTicket(concertId, quantity, { value: payment });

      const ticket = await ticketPurchase.getTicket(1n);
      expect(ticket.concertId).to.equal(concertId);
      expect(ticket.quantity).to.equal(quantity);
      expect(ticket.amountPaid).to.equal(payment);
    });

    it('Should get user tickets (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      for (let i = 0; i < 3; i++) {
        await ticketPurchase
          .connect(buyer1)
          .purchaseTicket(`concert${i}`, 1n, { value: ethers.parseEther('0.1') });
      }

      const userTickets = await ticketPurchase.getUserTickets(buyer1.address);

      expect(userTickets.length).to.equal(3);
      expect(userTickets[0]).to.equal(1n);
      expect(userTickets[1]).to.equal(2n);
      expect(userTickets[2]).to.equal(3n);
    });

    it('Should check ticket validity (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      await ticketPurchase
        .connect(buyer1)
        .purchaseTicket('concert1', 1n, { value: ethers.parseEther('0.1') });

      const [valid, used, refunded] = await ticketPurchase.isTicketValid(1n);

      expect(valid).to.equal(true);
      expect(used).to.equal(false);
      expect(refunded).to.equal(false);
    });

    it('Should get user ticket count (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();

      for (let i = 0; i < 2; i++) {
        await ticketPurchase
          .connect(buyer1)
          .purchaseTicket(`concert${i}`, 1n, { value: ethers.parseEther('0.1') });
      }

      const count = await ticketPurchase.getUserTicketCount(buyer1.address);

      expect(count).to.equal(2n);
    });
  });

  // ==================== EVENT TESTS ====================

  describe('Events', function () {
    it('Should emit TicketPurchased event with correct args (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();
      const deploymentBlockNumber = await ethers.provider.getBlockNumber();

      const concertId = 'concert123';
      const quantity = 2n;
      const payment = ethers.parseEther('0.5');

      await ticketPurchase.connect(buyer1).purchaseTicket(concertId, quantity, { value: payment });

      const events = await ticketPurchase.queryFilter(
        ticketPurchase.filters.TicketPurchased(),
        deploymentBlockNumber,
        'latest',
      );

      expect(events.length).to.equal(1);
      expect(events[0].args.ticketId).to.equal(1n);
      expect(events[0].args.buyer).to.equal(buyer1.address);
      expect(events[0].args.concertId).to.equal(concertId);
      expect(events[0].args.quantity).to.equal(quantity);
      expect(events[0].args.amountPaid).to.equal(payment);
    });

    it('Should aggregate multiple purchase events correctly (POSITIVE)', async function () {
      const { ticketPurchase, buyer1 } = await deployTicketPurchaseFixture();
      const deploymentBlockNumber = await ethers.provider.getBlockNumber();

      const purchases = [
        { concert: 'concert1', qty: 1n, value: '0.1' },
        { concert: 'concert2', qty: 2n, value: '0.2' },
        { concert: 'concert3', qty: 3n, value: '0.3' },
      ];

      let totalAmount = 0n;
      for (const purchase of purchases) {
        const value = ethers.parseEther(purchase.value);
        totalAmount += value;
        await ticketPurchase
          .connect(buyer1)
          .purchaseTicket(purchase.concert, purchase.qty, { value });
      }

      const events = await ticketPurchase.queryFilter(
        ticketPurchase.filters.TicketPurchased(),
        deploymentBlockNumber,
        'latest',
      );

      expect(events.length).to.equal(3);

      let aggregatedAmount = 0n;
      for (const event of events) {
        aggregatedAmount += event.args.amountPaid;
      }

      expect(aggregatedAmount).to.equal(totalAmount);
      expect(await ticketPurchase.getContractBalance()).to.equal(totalAmount);
    });
  });
});

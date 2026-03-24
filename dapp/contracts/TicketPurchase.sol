// SPDX-License-Identifier: MIT
pragma solidity ^0.8.33;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TicketPurchase
 * @dev Pametna pogodba za nakup koncertnih vstopnic z ETH plačilom
 * @notice Omogoča nakup, vračilo in verifikacijo vstopnic
 */
contract TicketPurchase is Ownable, ReentrancyGuard {
    
    /* Strukture */
    
    struct Ticket {
        address buyer;           // Ethereum naslov kupca
        string concertId;        // MongoDB ID koncerta
        uint256 quantity;        // Število vstopnic
        uint256 amountPaid;      // Znesek plačan v wei
        uint256 timestamp;       // Čas nakupa
        bool used;               // Ali je vstopnica uporabljena
        bool refunded;           // Ali je vstopnica vrnjena
    }
    
    /* Spremenljivke stanja */
    
    mapping(uint256 => Ticket) public tickets;
    uint256 public ticketCounter;
    mapping(address => uint256[]) private userTickets;
    
    /* Eventi */
    
    event TicketPurchased(
        uint256 indexed ticketId,
        address indexed buyer,
        string concertId,
        uint256 quantity,
        uint256 amountPaid
    );
    
    event TicketRefunded(
        uint256 indexed ticketId,
        address indexed buyer,
        uint256 refundAmount
    );
    
    event TicketVerified(
        uint256 indexed ticketId,
        address indexed verifier
    );
    
    event FundsWithdrawn(
        address indexed owner,
        uint256 amount
    );
    
    /* Konstruktor */
    
    constructor() Ownable(msg.sender) {
        ticketCounter = 0;
    }
    
    /* Modifikatorji */
    
    modifier validTicketId(uint256 _ticketId) {
        require(_ticketId > 0 && _ticketId <= ticketCounter, "Vstopnica ne obstaja");
        _;
    }
    
    /* Glavne funkcije */
    
    /**
     * @dev Nakup vstopnice s plačilom v ETH
     * @param _concertId MongoDB ID koncerta
     * @param _quantity Število vstopnic (1-10)
     */
    function purchaseTicket(string memory _concertId, uint256 _quantity) 
        public 
        payable 
    {
        require(msg.value > 0, "Placilo je obvezno");
        require(_quantity > 0 && _quantity <= 10, "Kolicina mora biti med 1 in 10");
        require(bytes(_concertId).length > 0, "ConcertId je obvezen");
        
        ticketCounter++;
        
        tickets[ticketCounter] = Ticket({
            buyer: msg.sender,
            concertId: _concertId,
            quantity: _quantity,
            amountPaid: msg.value,
            timestamp: block.timestamp,
            used: false,
            refunded: false
        });
        
        userTickets[msg.sender].push(ticketCounter);
        
        emit TicketPurchased(
            ticketCounter,
            msg.sender,
            _concertId,
            _quantity,
            msg.value
        );
    }
    
    /**
     * @dev Vračilo vstopnice - lahko samo kupec ali lastnik
     * @param _ticketId ID vstopnice
     */
    function refundTicket(uint256 _ticketId) 
        public 
        nonReentrant 
        validTicketId(_ticketId)
    {
        Ticket storage ticket = tickets[_ticketId];
        
        require(!ticket.refunded, "Vstopnica je ze vrnjena");
        require(!ticket.used, "Vstopnica je ze uporabljena");
        require(
            msg.sender == ticket.buyer || msg.sender == owner(),
            "Nimate pravice za vracilo"
        );
        
        ticket.refunded = true;
        uint256 refundAmount = ticket.amountPaid;
        
        (bool success, ) = payable(ticket.buyer).call{value: refundAmount}("");
        require(success, "Vracilo ni uspelo");
        
        emit TicketRefunded(_ticketId, ticket.buyer, refundAmount);
    }
    
    /**
     * @dev Verifikacija vstopnice - lahko samo lastnik
     * @param _ticketId ID vstopnice
     */
    function verifyTicket(uint256 _ticketId) 
        public 
        onlyOwner 
        validTicketId(_ticketId)
    {
        Ticket storage ticket = tickets[_ticketId];
        
        require(!ticket.used, "Vstopnica je ze uporabljena");
        require(!ticket.refunded, "Vstopnica je vrnjena");
        
        ticket.used = true;
        
        emit TicketVerified(_ticketId, msg.sender);
    }
    
    /**
     * @dev Dvig vseh sredstev - lahko samo lastnik
     */
    function withdraw() 
        public 
        onlyOwner 
        nonReentrant 
    {
        uint256 balance = address(this).balance;
        require(balance > 0, "Ni sredstev za dvig");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Dvig ni uspel");
        
        emit FundsWithdrawn(owner(), balance);
    }
    
    /* View funkcije */
    
    /**
     * @dev Pridobi podatke o vstopnici
     */
    function getTicket(uint256 _ticketId) 
        public 
        view 
        validTicketId(_ticketId)
        returns (
            address buyer,
            string memory concertId,
            uint256 quantity,
            uint256 amountPaid,
            uint256 timestamp,
            bool used,
            bool refunded
        )
    {
        Ticket memory ticket = tickets[_ticketId];
        return (
            ticket.buyer,
            ticket.concertId,
            ticket.quantity,
            ticket.amountPaid,
            ticket.timestamp,
            ticket.used,
            ticket.refunded
        );
    }
    
    /**
     * @dev Pridobi vse vstopnice uporabnika
     */
    function getUserTickets(address _user) 
        public 
        view 
        returns (uint256[] memory)
    {
        return userTickets[_user];
    }
    
    /**
     * @dev Preveri veljavnost vstopnice
     */
    function isTicketValid(uint256 _ticketId) 
        public 
        view 
        validTicketId(_ticketId)
        returns (bool valid, bool used, bool refunded)
    {
        Ticket memory ticket = tickets[_ticketId];
        return (!ticket.used && !ticket.refunded, ticket.used, ticket.refunded);
    }
    
    /**
     * @dev Pridobi stanje pogodbe
     */
    function getContractBalance() 
        public 
        view 
        returns (uint256)
    {
        return address(this).balance;
    }
    
    /**
     * @dev Število vstopnic uporabnika
     */
    function getUserTicketCount(address _user) 
        public 
        view 
        returns (uint256)
    {
        return userTickets[_user].length;
    }
}

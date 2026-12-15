// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract ItemMarket is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Listing {
        address seller;
        uint256 tokenId;
        uint256 price;
    }

    IERC20 public immutable usdt;
    IERC721 public immutable collection;
    uint256 public nextId = 1;
    mapping(uint256 => Listing) public listings;
    mapping(uint256 => uint256) public activeListing;

    event Listed(uint256 indexed id, address indexed seller, uint256 indexed tokenId, uint256 price);
    event Cancelled(uint256 indexed id);
    event Purchased(uint256 indexed id, address indexed buyer, address indexed seller, uint256 tokenId, uint256 price);

    constructor(address usdt_, address collection_) {
        require(usdt_.code.length > 0 && collection_.code.length > 0 && usdt_ != collection_, "Invalid contracts");
        usdt = IERC20(usdt_);
        collection = IERC721(collection_);
    }

    // Prices are in USDT base units. The seller retains the item until settlement.
    function list(uint256 tokenId, uint256 price) external nonReentrant returns (uint256 id) {
        require(price > 0, "Zero price");
        require(collection.ownerOf(tokenId) == msg.sender, "Not owner");
        require(collection.getApproved(tokenId) == address(this), "Approve item first");
        uint256 oldId = activeListing[tokenId];
        if (oldId != 0) {
            require(listings[oldId].seller != msg.sender, "Cancel existing listing");
            _remove(oldId, tokenId);
            emit Cancelled(oldId);
        }
        id = nextId++;
        listings[id] = Listing(msg.sender, tokenId, price);
        activeListing[tokenId] = id;
        emit Listed(id, msg.sender, tokenId, price);
    }

    function cancel(uint256 id) external nonReentrant {
        Listing memory item = listings[id];
        require(item.seller == msg.sender, "Not seller");
        _remove(id, item.tokenId);
        emit Cancelled(id);
    }

    function buy(uint256 id) external nonReentrant {
        Listing memory item = listings[id];
        require(item.seller != address(0), "Listing closed");
        require(msg.sender != item.seller, "Self purchase");
        require(collection.ownerOf(item.tokenId) == item.seller, "Owner changed");
        // ERC-721 clears per-item approval on transfer, even if an operator stays approved.
        require(collection.getApproved(item.tokenId) == address(this), "Item approval revoked");
        _remove(id, item.tokenId);
        uint256 beforeBalance = usdt.balanceOf(item.seller);
        usdt.safeTransferFrom(msg.sender, item.seller, item.price);
        require(usdt.balanceOf(item.seller) == beforeBalance + item.price, "Incorrect payment");
        collection.safeTransferFrom(item.seller, msg.sender, item.tokenId);
        emit Purchased(id, msg.sender, item.seller, item.tokenId, item.price);
    }

    function _remove(uint256 id, uint256 tokenId) private {
        delete listings[id];
        delete activeListing[tokenId];
    }
}

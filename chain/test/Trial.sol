// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {GameItems} from "./GameItems.sol";
import {ItemMarket} from "./ItemMarket.sol";
import {MockUSDT} from "./test/Mocks.sol";
import {ERC721Holder} from "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";

contract Buyer is ERC721Holder {
    function pay(MockUSDT cash, ItemMarket market, uint256 listing, uint256 price) external {
        cash.approve(address(market), price);
        market.buy(listing);
    }
}

// Only run as a contract-creation eth_call. All state is discarded after the call.
contract Trial {
    constructor(address signer, bytes32 mint, uint256 deadline, bytes memory signature) {
        require(block.chainid == 25925);
        MockUSDT cash = new MockUSDT();
        GameItems skins = new GameItems(address(this), "");
        ItemMarket market = new ItemMarket(address(cash), address(skins));
        Buyer buyer = new Buyer();
        skins.setClaimSigner(signer);
        skins.claimSolana(mint, deadline, signature);
        uint256 id = skins.tokenOfOwnerByIndex(address(this), 0);
        require(skins.claimed(mint) && skins.ownerOf(id) == address(this));
        try skins.claimSolana(mint, deadline, signature) { revert("Duplicate claim succeeded"); } catch {}
        uint256 price = 10250000;
        cash.mint(address(buyer), 100000000);
        skins.approve(address(market), id);
        uint256 listing = market.list(id, price);
        buyer.pay(cash, market, listing, price);
        require(skins.ownerOf(id) == address(buyer) && market.activeListing(id) == 0);
        require(cash.balanceOf(address(this)) == price && cash.balanceOf(address(buyer)) == 89750000);
        bytes memory result = abi.encode(id, cash.balanceOf(address(this)), cash.balanceOf(address(buyer)));
        assembly { return(add(result, 32), mload(result)) }
    }
}

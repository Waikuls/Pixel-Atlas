// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721Enumerable} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

/// Optional game collection. Issue a unique token ID for each earned item.
contract GameItems is ERC721Enumerable, Ownable2Step, EIP712 {
    uint256 private constant REWARD_FLAG = 1 << 255;
    bytes32 private constant CLAIM_TYPEHASH =
        keccak256("SolanaClaim(address recipient,bytes32 mint,uint256 deadline)");
    string private metadataBase;
    address public claimSigner;
    mapping(bytes32 => bool) public claimed;

    event ClaimSignerChanged(address indexed signer);
    event SolanaClaimed(bytes32 indexed mint, address indexed recipient, uint256 indexed tokenId);

    constructor(address issuer, string memory baseURI)
        ERC721("Pixel War Items", "PXWAR")
        Ownable(issuer)
        EIP712("Pixel War Items", "1")
    {
        metadataBase = baseURI;
    }

    function mint(address player, uint256 tokenId) external onlyOwner {
        require(tokenId < REWARD_FLAG, "Reserved reward ID");
        _safeMint(player, tokenId);
    }

    function setClaimSigner(address signer) external onlyOwner {
        claimSigner = signer;
        emit ClaimSignerChanged(signer);
    }

    function claimSolana(bytes32 solanaMint, uint256 deadline, bytes calldata signature) external {
        require(claimSigner != address(0), "Claims disabled");
        require(solanaMint != bytes32(0) && !claimed[solanaMint], "Invalid or claimed mint");
        require(block.timestamp <= deadline, "Claim expired");
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(CLAIM_TYPEHASH, msg.sender, solanaMint, deadline)));
        require(ECDSA.recover(digest, signature) == claimSigner, "Invalid signature");

        claimed[solanaMint] = true;
        uint256 tokenId = uint256(keccak256(abi.encodePacked(solanaMint))) | REWARD_FLAG;
        _safeMint(msg.sender, tokenId);
        emit SolanaClaimed(solanaMint, msg.sender, tokenId);
    }

    function _baseURI() internal view override returns (string memory) {
        return metadataBase;
    }
}

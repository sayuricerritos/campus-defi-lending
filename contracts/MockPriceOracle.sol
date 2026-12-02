// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract MockPriceOracle is Ownable {
    uint256 public price; // 18 decimales. 2 * 10^18 significa 1 CAMP = 2 cUSD

    event PriceUpdated(uint256 previousPrice, uint256 newPrice);

    constructor(uint256 initialPrice) Ownable(msg.sender) {
        require(initialPrice > 0, "Invalid price");
        price = initialPrice;
    }

    function setPrice(uint256 newPrice) external onlyOwner {
        require(newPrice > 0, "Invalid price");
        uint256 previousPrice = price;
        price = newPrice;
        emit PriceUpdated(previousPrice, newPrice);
    }

    function getPrice() external view returns (uint256) {
        return price;
    }
}
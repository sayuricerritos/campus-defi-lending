// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CampusUSD is ERC20, Ownable {
    address public lendingPool;

    event LendingPoolConfigured(address indexed lendingPoolAddress);

    constructor() ERC20("Campus USD", "cUSD") Ownable(msg.sender) {}

    modifier onlyLendingPool() {
        require(msg.sender == lendingPool, "Only lending pool");
        _;
    }

    function setLendingPool(address lendingPoolAddress) external onlyOwner {
        require(lendingPoolAddress != address(0), "Invalid lending pool");
        require(lendingPool == address(0), "Lending pool already configured");
        lendingPool = lendingPoolAddress;
        emit LendingPoolConfigured(lendingPoolAddress);
    }

    function mint(address to, uint256 amount) external onlyLendingPool {
        require(to != address(0), "Invalid recipient");
        require(amount > 0, "Invalid amount");
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyLendingPool {
        require(from != address(0), "Invalid account");
        require(amount > 0, "Invalid amount");
        _burn(from, amount);
    }
}
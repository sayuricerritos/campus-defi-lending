// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ICampusUSD {
    function mint(address to, uint256 amount) external;
    function burn(address from, uint256 amount) external;
}

interface IPriceOracle {
    function getPrice() external view returns (uint256);
}

contract LendingPool is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable collateralToken;
    ICampusUSD public immutable campusUSD;
    IPriceOracle public immutable priceOracle;

    uint256 public constant MAX_LTV = 50; // Máximo préstamo: 50%
    uint256 public constant LIQUIDATION_THRESHOLD = 75; // Umbral de liquidación: 75%
    uint256 public constant LIQUIDATION_BONUS = 5; // Bono liquidador: 5%

    mapping(address => uint256) public collateralBalance;
    mapping(address => uint256) public debtBalance;

    event CollateralDeposited(address indexed user, uint256 amount);
    event CollateralWithdrawn(address indexed user, uint256 amount);
    event Borrowed(address indexed user, uint256 amount);
    event Repaid(address indexed user, uint256 amount);
    event Liquidated(address indexed borrower, address indexed liquidator, uint256 debtRepaid, uint256 collateralSeized);

    constructor(address collateralTokenAddress, address campusUSDAddress, address priceOracleAddress) {
        require(collateralTokenAddress != address(0), "Invalid collateral token");
        require(campusUSDAddress != address(0), "Invalid CampusUSD");
        require(priceOracleAddress != address(0), "Invalid oracle");

        collateralToken = IERC20(collateralTokenAddress);
        campusUSD = ICampusUSD(campusUSDAddress);
        priceOracle = IPriceOracle(priceOracleAddress);
    }

    function depositCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than zero");
        collateralBalance[msg.sender] += amount;
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        emit CollateralDeposited(msg.sender, amount);
    }

    function borrow(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than zero");
        uint256 newDebt = debtBalance[msg.sender] + amount;
        require(newDebt <= getMaximumBorrow(msg.sender), "Insufficient collateral");

        debtBalance[msg.sender] = newDebt;
        campusUSD.mint(msg.sender, amount);
        emit Borrowed(msg.sender, amount);
    }

    function repay(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than zero");
        require(amount <= debtBalance[msg.sender], "Amount exceeds debt");

        debtBalance[msg.sender] -= amount;
        campusUSD.burn(msg.sender, amount);
        emit Repaid(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than zero");
        require(amount <= collateralBalance[msg.sender], "Insufficient collateral");

        uint256 remainingCollateral = collateralBalance[msg.sender] - amount;
        uint256 remainingValue = calculateCollateralValue(remainingCollateral);
        uint256 maximumDebt = (remainingValue * MAX_LTV) / 100;

        require(debtBalance[msg.sender] <= maximumDebt, "Withdrawal would make loan unsafe");

        collateralBalance[msg.sender] = remainingCollateral;
        collateralToken.safeTransfer(msg.sender, amount);
        emit CollateralWithdrawn(msg.sender, amount);
    }

    function liquidate(address borrower, uint256 repaymentAmount) external nonReentrant {
        require(borrower != address(0), "Invalid borrower");
        require(borrower != msg.sender, "Cannot liquidate yourself");
        require(isLiquidatable(borrower), "Position is healthy");
        require(repaymentAmount > 0, "Invalid repayment amount");
        require(repaymentAmount <= debtBalance[borrower], "Amount exceeds debt");

        uint256 price = priceOracle.getPrice();
        uint256 baseCollateral = (repaymentAmount * 1e18) / price;
        uint256 collateralToSeize = (baseCollateral * (100 + LIQUIDATION_BONUS)) / 100;

        require(collateralToSeize <= collateralBalance[borrower], "Not enough collateral");

        debtBalance[borrower] -= repaymentAmount;
        collateralBalance[borrower] -= collateralToSeize;

        campusUSD.burn(msg.sender, repaymentAmount);
        collateralToken.safeTransfer(msg.sender, collateralToSeize);

        emit Liquidated(borrower, msg.sender, repaymentAmount, collateralToSeize);
    }

    function calculateCollateralValue(uint256 amount) public view returns (uint256) {
        uint256 price = priceOracle.getPrice();
        return (amount * price) / 1e18;
    }

    function getCollateralValue(address user) public view returns (uint256) {
        return calculateCollateralValue(collateralBalance[user]);
    }

    function getMaximumBorrow(address user) public view returns (uint256) {
        return (getCollateralValue(user) * MAX_LTV) / 100;
    }

    function isLiquidatable(address user) public view returns (bool) {
        uint256 debt = debtBalance[user];
        if (debt == 0) return false;
        uint256 liquidationLimit = (getCollateralValue(user) * LIQUIDATION_THRESHOLD) / 100;
        return debt > liquidationLimit;
    }

    function getPosition(address user) external view returns (uint256 collateral, uint256 collateralValue, uint256 debt, uint256 maximumBorrow, bool liquidatable) {
        collateral = collateralBalance[user];
        collateralValue = getCollateralValue(user);
        debt = debtBalance[user];
        maximumBorrow = getMaximumBorrow(user);
        liquidatable = isLiquidatable(user);
    }
}
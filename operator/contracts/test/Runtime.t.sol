// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {ImdChristmasTreeV3} from "../src/ImdChristmasTreeV3.sol";

/// Deploys the Tree with the mainnet constructor argument and checks the runtime
/// matches the code deployed at 0xfe324945bf6dd21f293cfadeabf2515a76874055.
contract RuntimeTest is Test {
    address constant MAINNET_OWNER = 0x48E4E74fE1d0c14404cEB57B9fec5b21329C6ec9;
    bytes32 constant MAINNET_CODEHASH = 0xca2246b2ae1aadab03e2e90a4011d54cafa0d1c41648cfe2bf8a42cbfdd2b6f5;
    uint256 constant MAINNET_CODESIZE = 19486;

    function test_runtimeMatchesMainnet() public {
        ImdChristmasTreeV3 tree = new ImdChristmasTreeV3(MAINNET_OWNER);
        assertEq(address(tree).code.length, MAINNET_CODESIZE, "runtime size");
        assertEq(address(tree).codehash, MAINNET_CODEHASH, "runtime code hash");
    }
}

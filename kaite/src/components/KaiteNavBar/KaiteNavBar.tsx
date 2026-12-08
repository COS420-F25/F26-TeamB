import React from 'react';
import './KaiteNavBar.css';
import {
  MDBRow,
  MDBNavbar,
  MDBNavbarBrand,
  MDBNavbarNav,
  MDBNavbarItem,
  MDBNavbarLink
} from 'mdb-react-ui-kit';
import 'mdb-react-ui-kit/dist/css/mdb.min.css';

interface KaiteNavBarProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    onLogout?: () => void;
}


function KaiteNavBar({ screenSetter, onLogout }: KaiteNavBarProps): React.JSX.Element {
    
    return (
      <MDBNavbar light className="main-navbar px-4">
        <MDBNavbarBrand className="fw-bold">KAIte</MDBNavbarBrand>
        <MDBNavbarNav 
        fullWidth={false}
        className="d-flex flex-row align-items-center ms-auto">
          <MDBNavbarItem onClick={() => {screenSetter(1)}}>
            <MDBNavbarLink href="#home">Dashboard</MDBNavbarLink>
          </MDBNavbarItem>
          <MDBNavbarItem onClick={() => {screenSetter(6)}}>
            <MDBNavbarLink href="#chat-history">Chat History</MDBNavbarLink>
          </MDBNavbarItem>
          <MDBNavbarItem onClick={() => {screenSetter(3)}}>
            <MDBNavbarLink href="#goals">Goals</MDBNavbarLink>
          </MDBNavbarItem>
          <MDBNavbarItem>
            <MDBNavbarLink href="#settings">Settings</MDBNavbarLink>
          </MDBNavbarItem>
          <MDBNavbarItem onClick={() => {onLogout?.(); screenSetter(0)}}>
            <MDBNavbarLink href="#log-out">Log Out</MDBNavbarLink>
          </MDBNavbarItem>
          <MDBNavbarItem>
            <div className="main-avatar">{"NM"}</div>
          </MDBNavbarItem>
        </MDBNavbarNav>
      </MDBNavbar>
    );
}
export default KaiteNavBar;
use keyring::Entry;
use reqwest::{StatusCode, blocking::Client};
use crate::structures::CLiLogin;
use std::{io::{self, Write}};
// also check the auth token
const BASE_DOMAIN: &str = "http://127.0.0.1:9000/v1/cli_functions/";

pub fn init_login(user_name:&str) {
    if let Err(e) = save_cread(user_name.trim()) {
        println!("Error: {}", e);
        return;
    }
    println!("Credential Saved")
}

fn check_cread(user_name:&str,token: &str)-> Result<(), Box<dyn std::error::Error>>{
    let payload=CLiLogin{
        username:user_name.to_string(),
        token: token.to_string()
    };
    // checking a cread from server
    let resp= Client::new().post(format!("{BASE_DOMAIN}login/"))
    .json(&payload)
    .send()?;

    if resp.status() == StatusCode::OK{
        Ok(())
    }else
    if resp.status() == StatusCode::NOT_FOUND{
        Err("Wrong Credential Provided".into())
    }
    else {
        Err(format!("Something went wrong in the server StatusCode ({})",resp.status()).into())
    }

}


fn save_cread(user_name:&str) -> Result<(), Box<dyn std::error::Error>> {
    let mut  token=String::new();
    print!("Enter Password: ");
    io::stdout().flush()?;
    io::stdin().read_line(&mut token)?;
    check_cread(user_name,&token)?;
    let entry = Entry::new("Moorage", "Etheric_Sea")?;
    entry.set_password(&token)?;
    Ok(())
}

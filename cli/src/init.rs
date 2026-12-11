use moor::get_docker_path;
use std::{io::{self, Write}};
use keyring::Entry;

pub fn init(){
    if let Err(e)=get_docker_path(){
        println!("Docker error: {}",e);
    }
    let mut  base_url=String::new();
    print!("Enter Domain (ex: http(s)://example.com ):  ");
    io::stdout().flush().unwrap();
    io::stdin().read_line(&mut base_url).unwrap();
    // TODO: write code to check the domain correctness

    //TODO: use config file to store the base domain
    let entry = Entry::new("Moorage", "Etheric_Sea").unwrap();
    entry.set_password(&base_url.trim()).unwrap();
}
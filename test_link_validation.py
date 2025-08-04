#!/usr/bin/env python3
"""
Test script to validate that our local opportunities system is providing working links
"""

import requests
import json
import sys

def test_link_validation():
    # Test the local opportunities API
    test_url = "http://localhost:5000/api/local-opportunities/San Francisco/improve_relationships?values=personal_growth,integrity,security"
    
    try:
        print("Testing local opportunities API...")
        response = requests.get(test_url)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ API Response received")
            print(f"Title: {data.get('title', 'N/A')}")
            print(f"Venue: {data.get('venue', 'N/A')}")
            
            # Test the provided link
            link = data.get('link')
            if link:
                print(f"Testing link: {link}")
                try:
                    link_response = requests.head(link, timeout=5, allow_redirects=True)
                    if link_response.status_code in [200, 301, 302, 403]:
                        print(f"✓ Link is working (Status: {link_response.status_code})")
                        return True
                    else:
                        print(f"✗ Link failed (Status: {link_response.status_code})")
                        return False
                except requests.RequestException as e:
                    print(f"✗ Link validation error: {e}")
                    return False
            else:
                print("✗ No link provided in response")
                return False
        else:
            print(f"✗ API request failed (Status: {response.status_code})")
            return False
            
    except requests.RequestException as e:
        print(f"✗ API request error: {e}")
        return False

if __name__ == "__main__":
    success = test_link_validation()
    sys.exit(0 if success else 1)